import { actionRoles, actionsOf, compactBeats, resolveBeats, stillActionsOf, type Action, type ActionRole } from '../animation/index.js';
import type { BoardDocument, BoardElement } from '../core/index.js';
import type { EditorMessages } from './types.js';

export interface SequenceHooks {
  messages: EditorMessages;
  document(): BoardDocument;
  ratio(): number;
  selectedId(): string | null;
  select(id: string): void;
  /** Stores beats; `still` also turns one arrow into a still arrow, or back into a played one. */
  setBeats(beats: Map<string, number>, message: string, still?: StillChange): void;
  autoOrder(): void;
  play(beat?: number): void;
}

/** One arrow changing between played and still (drawn only). */
export interface StillChange { id: string; still: boolean }

const escape = (value: string): string => value.replace(/[&<>"']/g, character => `&#${character.charCodeAt(0)};`);
const ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.5v13l10-6.5z" fill="currentColor" stroke="none"/></svg>';

/** Who an element is, as a coach says it: "#1", "D2", "Coach". */
export function elementName(element: BoardElement | undefined, messages: EditorMessages): string | undefined {
  if (!element) return undefined;
  const number = element.data?.number;
  if (/coach/.test(element.type)) return messages.coach;
  if (number === undefined || number === null || number === '') return undefined;
  return (/defender/.test(element.type) ? messages.defenderShort : messages.attackerShort ?? '{number}').replace('{number}', String(number));
}

/** One line describing a movement: "#1 passe à #2". */
export function describeAction(action: Action, document: BoardDocument, messages: EditorMessages, role: ActionRole = {}): string {
  const byId = new Map(document.elements.map(element => [element.id, element]));
  const from = action.connector.from;
  const to = action.connector.to;
  const actor = elementName(byId.get(role.actor ?? (from && 'element' in from ? from.element : '')), messages);
  const target = elementName(byId.get(role.receiver ?? (to && 'element' in to ? to.element : '')), messages);
  const who = actor ?? messages.actionSomeone;
  const template = action.kind === 'pass' && target ? messages.actionPassTo : {
    run: messages.actionRun,
    dribble: messages.actionDribble,
    pass: messages.actionPass,
    shot: messages.actionShot,
    screen: messages.actionScreen
  }[action.kind];
  const text = template.replace('{actor}', who).replace('{target}', target ?? '');
  const label = typeof action.connector.data?.label === 'string' ? action.connector.data.label.trim() : '';
  return label ? `${text} · ${label}` : text;
}

/**
 * Moves one action a beat earlier (-1) or later (+1). Next to another beat, it joins it
 * (the two then happen together); from the first or last beat, while it shares that beat,
 * it gets a beat of its own before or after. Returns null when the move changes nothing.
 */
export function shiftActionBeat(beats: ReadonlyMap<string, number>, id: string, direction: -1 | 1): Map<string, number> | null {
  const beat = beats.get(id);
  if (beat === undefined) return null;
  const values = [...beats.values()];
  const count = Math.max(...values);
  const alone = values.filter(value => value === beat).length === 1;
  const next = new Map(beats);
  if (direction < 0) {
    if (beat > 1) next.set(id, beat - 1);
    else if (alone) return null;
    else for (const [key, value] of next) next.set(key, key === id ? 1 : value + 1);
  } else {
    if (beat < count) next.set(id, beat + 1);
    else if (alone) return null;
    else next.set(id, count + 1);
  }
  return compactBeats(next);
}

/**
 * The "Séquence" panel: the step's movements grouped by beat, to reorder by
 * drag and drop or with each action's ↑/↓ (touch screens), move a whole beat
 * earlier or later, and play one beat.
 */
export class SequencePanel {
  private dragged: string | null = null;

  constructor(private readonly host: HTMLElement, private readonly hooks: SequenceHooks) {
    host.addEventListener('click', event => this.handleClick(event));
    host.addEventListener('dragstart', event => {
      const row = (event.target as Element).closest<HTMLElement>('[data-action-id]');
      if (!row) return;
      this.dragged = row.dataset.actionId ?? null;
      event.dataTransfer?.setData('text/plain', this.dragged ?? '');
      if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
      row.classList.add('is-dragging');
    });
    host.addEventListener('dragend', () => {
      this.dragged = null;
      host.querySelectorAll('.is-dragging, .is-drop-target').forEach(element => element.classList.remove('is-dragging', 'is-drop-target'));
    });
    host.addEventListener('dragover', event => {
      const zone = (event.target as Element).closest<HTMLElement>('[data-drop-beat]');
      if (!zone || !this.dragged) return;
      event.preventDefault();
      host.querySelectorAll('.is-drop-target').forEach(element => element !== zone && element.classList.remove('is-drop-target'));
      zone.classList.add('is-drop-target');
    });
    host.addEventListener('drop', event => {
      const zone = (event.target as Element).closest<HTMLElement>('[data-drop-beat]');
      const id = this.dragged ?? event.dataTransfer?.getData('text/plain');
      if (!zone || !id) return;
      event.preventDefault();
      this.moveTo(id, Number(zone.dataset.dropBeat));
    });
  }

  render(): void {
    const { messages } = this.hooks;
    const document = this.hooks.document();
    const actions = actionsOf(document);
    const stills = stillActionsOf(document);
    const selected = this.hooks.selectedId();
    const stillSection = stills.length ? `<section class="sb-editor__beat sb-editor__beat--still" data-drop-beat="0">
        <header><span class="sb-editor__beat-number" aria-hidden="true">–</span><strong>${escape(messages.notAnimatedSection)}</strong></header>
        <ul>
          ${stills.map(action => `<li draggable="true" data-action-id="${escape(action.id)}" class="${action.id === selected ? 'is-selected' : ''}">
            <i style="--sb-action-color:${escape(String(action.connector.style?.color ?? '#2563eb'))}" data-kind="${action.kind}" aria-hidden="true"></i>
            <span>${escape(describeAction(action, document, messages))}</span>
            <b aria-hidden="true">⋮⋮</b>
          </li>`).join('')}
        </ul>
        <p class="sb-editor__hint">${escape(messages.notAnimatedHint)}</p>
      </section>` : '';
    if (!actions.length) {
      this.host.innerHTML = `<h2 class="sb-editor__section-title">${escape(messages.sequence)}</h2><p class="sb-editor__hint">${escape(messages.sequenceEmpty)}</p>${stills.length ? stillSection + `<button type="button" class="sb-editor__new-beat" data-sequence="new" data-drop-beat="1" title="${escape(messages.newBeatHint)}">＋ ${escape(messages.newBeat)}</button>` : ''}`;
      return;
    }
    const beats = resolveBeats(document, { ratio: this.hooks.ratio() });
    const roles = actionRoles(document, { ratio: this.hooks.ratio() });
    const count = Math.max(...beats.values());
    const groups = Array.from({ length: count }, (_, index) => actions.filter(action => beats.get(action.id) === index + 1));
    this.host.innerHTML = `
      <div class="sb-editor__sequence-header">
        <h2 class="sb-editor__section-title">${escape(messages.sequence)}</h2>
        <button type="button" class="sb-editor__sequence-play" data-sequence="play" title="${escape(messages.previewStep)}" aria-label="${escape(messages.previewStep)}">${ICON_PLAY}<span>${escape(messages.preview)}</span></button>
      </div>
      <ol class="sb-editor__beats">
        ${groups.map((group, index) => {
          const beat = index + 1;
          return `<li class="sb-editor__beat" data-drop-beat="${beat}">
            <header>
              <span class="sb-editor__beat-number">${beat}</span>
              <strong>${escape(messages.beatOption.replace('{beat}', String(beat)))}</strong>
              <span class="sb-editor__beat-tools">
                <button type="button" data-sequence="earlier" data-beat="${beat}" ${beat === 1 ? 'disabled' : ''} title="${escape(messages.moveBeatEarlier)}" aria-label="${escape(messages.moveBeatEarlier)}">↑</button>
                <button type="button" data-sequence="later" data-beat="${beat}" ${beat === count ? 'disabled' : ''} title="${escape(messages.moveBeatLater)}" aria-label="${escape(messages.moveBeatLater)}">↓</button>
                <button type="button" data-sequence="play-beat" data-beat="${beat}" title="${escape(messages.previewBeat.replace('{beat}', String(beat)))}" aria-label="${escape(messages.previewBeat.replace('{beat}', String(beat)))}">${ICON_PLAY}</button>
              </span>
            </header>
            <ul>
              ${group.map(action => `<li draggable="true" data-action-id="${escape(action.id)}" class="${action.id === selected ? 'is-selected' : ''}">
                <i style="--sb-action-color:${escape(String(action.connector.style?.color ?? '#2563eb'))}" data-kind="${action.kind}" aria-hidden="true"></i>
                <span>${escape(describeAction(action, document, messages, roles.get(action.id)))}</span>
                <span class="sb-editor__action-tools">
                  <button type="button" data-sequence="action-earlier" ${shiftActionBeat(beats, action.id, -1) ? '' : 'disabled'} title="${escape(messages.moveActionEarlier)}" aria-label="${escape(messages.moveActionEarlier)}">↑</button>
                  <button type="button" data-sequence="action-later" ${shiftActionBeat(beats, action.id, 1) ? '' : 'disabled'} title="${escape(messages.moveActionLater)}" aria-label="${escape(messages.moveActionLater)}">↓</button>
                </span>
                <b aria-hidden="true">⋮⋮</b>
              </li>`).join('')}
            </ul>
          </li>`;
        }).join('')}
      </ol>
      <button type="button" class="sb-editor__new-beat" data-sequence="new" data-drop-beat="${count + 1}" title="${escape(messages.newBeatHint)}">＋ ${escape(messages.newBeat)}</button>
      ${stillSection}
      <p class="sb-editor__hint">${escape(messages.sequenceHint)}</p>
      <button type="button" class="sb-editor__secondary-button" data-sequence="auto">${escape(messages.autoOrder)}</button>`;
  }

  private handleClick(event: Event): void {
    const button = (event.target as Element).closest<HTMLButtonElement>('[data-sequence]');
    if (button) {
      const beat = Number(button.dataset.beat);
      switch (button.dataset.sequence) {
        case 'play': return this.hooks.play();
        case 'play-beat': return this.hooks.play(beat);
        case 'earlier': return this.swap(beat, beat - 1);
        case 'later': return this.swap(beat, beat + 1);
        case 'auto': return this.hooks.autoOrder();
        case 'action-earlier':
        case 'action-later': {
          const id = button.closest<HTMLElement>('[data-action-id]')?.dataset.actionId;
          const beats = id ? shiftActionBeat(this.current(), id, button.dataset.sequence === 'action-earlier' ? -1 : 1) : null;
          if (!id || !beats) return;
          this.hooks.setBeats(beats, this.hooks.messages.beatUpdated);
          return;
        }
        case 'new': {
          const selected = this.hooks.selectedId();
          const document = this.hooks.document();
          if (selected && [...actionsOf(document), ...stillActionsOf(document)].some(action => action.id === selected)) this.moveTo(selected, Number(button.dataset.dropBeat));
          return;
        }
      }
      return;
    }
    const row = (event.target as Element).closest<HTMLElement>('[data-action-id]');
    if (row?.dataset.actionId) this.hooks.select(row.dataset.actionId);
  }

  private current(): Map<string, number> {
    return resolveBeats(this.hooks.document(), { ratio: this.hooks.ratio() });
  }

  /** Moves an arrow to a beat; beat 0 makes it a still arrow, a beat brings a still arrow back into play. */
  private moveTo(id: string, beat: number): void {
    const beats = this.current();
    const still = stillActionsOf(this.hooks.document()).some(action => action.id === id);
    if ((!beats.has(id) && !still) || !Number.isInteger(beat) || beat < 0) return;
    if (beat === 0) {
      if (still) return;
      beats.delete(id);
      this.hooks.setBeats(compactBeats(beats), this.hooks.messages.notAnimatedUpdated, { id, still: true });
      return;
    }
    beats.set(id, beat);
    this.hooks.setBeats(compactBeats(beats), this.hooks.messages.beatUpdated, still ? { id, still: false } : undefined);
  }

  private swap(beat: number, other: number): void {
    const beats = this.current();
    for (const [id, value] of beats) {
      if (value === beat) beats.set(id, other);
      else if (value === other) beats.set(id, beat);
    }
    this.hooks.setBeats(beats, this.hooks.messages.beatUpdated);
  }
}
