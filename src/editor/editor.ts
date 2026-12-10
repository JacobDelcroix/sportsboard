import { CoreElements, isSequenceDocument, MAX_SEQUENCE_STEPS, sequenceStepId, validateBoardDocument, validateSequenceDocument, type SportsBoard, type BoardChangeDetail, type BoardDocument, type BoardElement, type BoardElementActivateDetail, type BoardImageOptions, type BoardWaypointDetail, type Endpoint, type HistoryState, type Point, type SequenceDocument, type SequenceStep } from '../core/index.js';
import { defineSportsBoardViewerElement, SportsBoardViewerElement } from '../element/viewer-element.js';
import { renderSportsBoardThumbnail, renderSportsBoardThumbnailDataURL, SportsBoardCanvas, type SportsBoardThumbnailOptions } from '../viewer/index.js';
import { actionsOf, buildTimeline, compactBeats, inferBeats, isStill, matchElements, movementOf, resolveBeats, StepPlayer, type StepPlayerState } from '../animation/index.js';
import { createClipboardElement } from './clipboard.js';
import { SequencePanel, type StillChange } from './sequence.js';
import { attachToSelectedMagnetTarget, shouldRefreshColorPalette, steppedRotation } from './change.js';
import { createCoreEditorTools, movementConversionPatch, type ConvertibleMovement } from './generic-tools.js';
import { resolveEditorMessages } from './i18n.js';
import { findFreeSpot } from './placement.js';
import { mountEditorStyles } from './styles.js';
import type { EditorChangeDetail, EditorConnectorTool, EditorDirtyDetail, EditorElementTool, EditorMessages, EditorSaveDetail, EditorSportDefinition, EditorStepChangeDetail, SportsBoardEditorOptions } from './types.js';

const clone = <T>(value: T): T => structuredClone(value);
type EditorInput = BoardDocument | SequenceDocument | string;
const parseInput = (data?: EditorInput): BoardDocument | SequenceDocument | undefined => data === undefined ? undefined : clone(typeof data === 'string' ? JSON.parse(data) as BoardDocument | SequenceDocument : data);
const withoutMovements = (document: BoardDocument): BoardDocument => {
  const next = clone(document);
  next.elements = next.elements.filter(element => element.type !== CoreElements.connector);
  if (next.meta) {
    const { notes: _notes, ...meta } = next.meta;
    next.meta = Object.keys(meta).length ? meta : undefined;
    if (!next.meta) delete next.meta;
  }
  return next;
};
const DEFAULT_COLORS = [
  { value: '#0f172a', label: 'Slate 900' }, { value: '#475569', label: 'Slate 600' },
  { value: '#dc2626', label: 'Red 600' }, { value: '#f97316', label: 'Orange 500' },
  { value: '#f59e0b', label: 'Amber 500' }, { value: '#eab308', label: 'Yellow 500' },
  { value: '#65a30d', label: 'Lime 600' }, { value: '#10b981', label: 'Emerald 500' },
  { value: '#14b8a6', label: 'Teal 500' }, { value: '#0891b2', label: 'Cyan 600' },
  { value: '#2563eb', label: 'Blue 600' }, { value: '#4f46e5', label: 'Indigo 600' },
  { value: '#7c3aed', label: 'Violet 600' }, { value: '#d946ef', label: 'Fuchsia 500' },
  { value: '#ec4899', label: 'Pink 500' }
] as const;
const isColor = (value: unknown): value is string => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
const colorChannels = (color: string): [number, number, number] => [1, 3, 5].map(index => Number.parseInt(color.slice(index, index + 2), 16)) as [number, number, number];
const colorsAreClose = (left: string, right: string): boolean => {
  if (!isColor(left) || !isColor(right)) return left.toLowerCase() === right.toLowerCase();
  const a = colorChannels(left);
  const b = colorChannels(right);
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 32;
};
const uniqueColors = <T extends { value: string }>(colors: T[], excluded: string[] = []): T[] => {
  const result: T[] = [];
  for (const color of colors) if (!excluded.some(value => colorsAreClose(value, color.value)) && !result.some(value => colorsAreClose(value.value, color.value))) result.push(color);
  return result;
};
const icon = (paths: string): string => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${paths}</svg>`;
const ICONS = {
  undo: icon('<path d="M9 7 4 12l5 5"/><path d="M5 12h8a6 6 0 0 1 6 6"/>'),
  redo: icon('<path d="m15 7 5 5-5 5"/><path d="M19 12h-8a6 6 0 0 0-6 6"/>'),
  delete: icon('<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>'),
  clear: icon('<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/>'),
  notes: icon('<path d="M6 3h9l3 3v15H6z"/><path d="M14 3v4h4M9 11h6M9 15h6"/>'),
  help: icon('<circle cx="12" cy="12" r="9"/><path d="M9.8 9a2.4 2.4 0 1 1 3.5 2.1c-.9.5-1.3 1-1.3 1.9"/><path d="M12 17h.01"/>'),
  close: icon('<path d="m7 7 10 10M17 7 7 17"/>'),
  save: icon('<path d="M5 4h12l2 2v14H5z"/><path d="M8 4v6h8V4M8 20v-6h8v6"/>'),
  tools: icon('<path d="M4 7h10M18 7h2M4 17h2m4 0h10M14 4v6M10 14v6"/>'),
  board: icon('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16M3 12h18"/>'),
  play: icon('<path d="M8 5.5v13l10-6.5z" fill="currentColor" stroke="none"/>'),
  left: icon('<path d="m15 6-6 6 6 6"/>'),
  right: icon('<path d="m9 6 6 6-6 6"/>'),
  plus: icon('<path d="M12 5v14M5 12h14"/>'),
  steps: icon('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'),
  duplicate: icon('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>'),
  inspector: icon('<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>')
} as const;

type MobilePanel = 'tools' | 'board' | 'inspector';

export class SportsBoardEditor extends EventTarget {
  readonly target: HTMLElement;
  private options: SportsBoardEditorOptions;
  private sport: EditorSportDefinition;
  private root!: HTMLDivElement;
  private boardHost!: HTMLDivElement;
  private canvas!: SportsBoardCanvas;
  private canvasElement?: SportsBoardViewerElement;
  private board!: SportsBoard;
  private selectedId: string | null = null;
  private draggedElement: EditorElementTool | null = null;
  private selectedColor = '#2563eb';
  private messages: EditorMessages;
  private notesHistoryOpen = false;
  private propertyHistoryOpen = false;
  private clipboard?: { element: BoardElement; document: BoardDocument };
  private pasteCount = 0;
  private toastTimer?: ReturnType<typeof setTimeout>;
  private sequence?: SequencePanel;
  private player?: StepPlayer;
  /** The steps of a sequence; null when the editor holds a single board. */
  private steps: SequenceStep[] | null = null;
  private activeStep = 0;
  private stepHistory = new Map<string, HistoryState>();
  private thumbnails = new Map<string, { source: BoardDocument; url: string }>();
  private thumbnailTimer?: ReturnType<typeof setTimeout>;
  private thumbnailRun = 0;
  private renameFrom = '';
  private quiet = false;
  private ending?: { source: BoardDocument; document: BoardDocument };
  private dirty = false;
  private swallowSpaceUp = false;
  private readonly beforeUnload = (event: BeforeUnloadEvent): void => {
    if (!this.dirty || !this.warnsOnUnsavedChanges()) return;
    event.preventDefault();
    event.returnValue = '';
  };

  constructor(target: string | HTMLElement, options: SportsBoardEditorOptions) {
    super();
    const element = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
    if (!element) throw new Error('SportsBoardEditor target was not found');
    if (!options.sport) throw new Error('SportsBoardEditor requires one sport definition');
    this.target = element;
    this.options = options;
    this.messages = resolveEditorMessages(options.locale, options.messages);
    if (options.saveLabel) this.messages.save = options.saveLabel;
    this.sport = options.sport;
    const initial = parseInput(options.data);
    const initialDocument = isSequenceDocument(initial) ? this.adoptSequence(initial, options.step) : initial;
    if (initialDocument && !this.supportsSurface(initialDocument.surface.type)) {
      throw new Error(`Sport '${this.sport.id}' does not support surface '${initialDocument.surface.type}'`);
    }
    this.render(initialDocument);
    globalThis.addEventListener?.('beforeunload', this.beforeUnload);
  }

  getBoard(): SportsBoard { return this.board; }

  /** Puts back undo and redo stacks of the step shown, e.g. after the editor was rebuilt. */
  setHistory(state: HistoryState): void { this.board.setHistory(state); this.updateToolbarState(); }

  /** True when the editor holds changes made since it was loaded or last saved. */
  isDirty(): boolean { return this.dirty; }
  /** Marks the current content as saved (or not), e.g. once the application stored it, or when storing it failed. */
  setDirty(dirty: boolean): void {
    if (this.dirty === dirty) return;
    this.dirty = dirty;
    this.root?.toggleAttribute('data-dirty', dirty);
    const save = this.root?.querySelector<HTMLButtonElement>('[data-action="save"]');
    if (save) save.title = dirty ? `${this.messages.save} · ${this.messages.unsavedChanges}` : this.messages.save;
    this.dispatchEvent(new CustomEvent<EditorDirtyDetail>('dirtychange', { detail: { dirty } }));
  }
  /** The board shown: for a sequence, its active step. */
  getDocument(): BoardDocument { this.flushNotes(); return this.board.getDocument(); }
  /** The sequence as JSON when the editor holds one, else the board. */
  toJSON(pretty = false): string {
    this.flushNotes();
    return this.steps ? JSON.stringify(this.getSequence(), null, pretty ? 2 : undefined) : this.board.toJSON(pretty);
  }
  toCanvas(options?: BoardImageOptions): HTMLCanvasElement { this.flushNotes(); return this.canvas.toCanvas(options); }
  toDataURL(options?: BoardImageOptions): string { this.flushNotes(); return this.canvas.toDataURL(options); }
  toBlob(options?: BoardImageOptions): Promise<Blob> { this.flushNotes(); return this.canvas.toBlob(options); }

  /** True when the editor holds a sequence of steps. */
  isSequence(): boolean { return this.steps !== null; }

  /** Every step, the active one as currently edited. A single board comes back as a one-step sequence. */
  getSequence(): SequenceDocument {
    this.flushNotes();
    if (!this.steps) return { schema: 'sportsboard-sequence', version: 1, steps: [{ id: sequenceStepId(), document: this.board.getDocument() }] };
    // The active step's document follows every board change (see the change listener).
    return clone({ schema: 'sportsboard-sequence', version: 1, steps: this.steps });
  }

  /** Edits a sequence, starting on one of its steps. */
  loadSequence(data: SequenceDocument | string, step = 0): void {
    const sequence = parseInput(data);
    if (!isSequenceDocument(sequence)) throw new Error('loadSequence expects a sportsboard-sequence document');
    this.flushNotes();
    this.render(this.adoptSequence(sequence, step));
  }

  /** The step being edited (0-based). */
  getActiveStep(): number { return this.steps ? this.activeStep : 0; }
  getStepCount(): number { return this.steps?.length ?? 1; }

  /** Shows another step of the sequence. */
  setActiveStep(index: number): void {
    if (!this.steps || index === this.activeStep) return;
    this.showStep(index);
  }

  /** An image of one step, for thumbnails and previews (webp, 640 px wide by default). */
  renderStepImage(index = this.getActiveStep(), options: Omit<SportsBoardThumbnailOptions, 'data' | 'sport'> = {}): Promise<Blob> {
    this.flushNotes();
    const document = this.steps ? (index === this.activeStep ? this.board.getDocument() : this.steps[index]?.document) : this.board.getDocument();
    if (!document) return Promise.reject(new Error(`Step ${index + 1} does not exist`));
    return renderSportsBoardThumbnail({ ...options, data: document, sport: this.sport });
  }

  load(data: EditorInput): void {
    const parsed = parseInput(data)!;
    if (isSequenceDocument(parsed)) return this.loadSequence(parsed);
    const document = parsed;
    this.steps = null;
    if (!this.supportsSurface(document.surface.type)) throw new Error(`Sport '${this.sport.id}' does not support surface '${document.surface.type}'`);
    validateBoardDocument(document, this.sport.createRegistry());
    this.flushNotes();
    this.render(document);
  }

  destroy(): void {
    this.stopPreview();
    if (this.thumbnailTimer) clearTimeout(this.thumbnailTimer);
    this.thumbnailRun += 1;
    this.flushNotes();
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.canvasElement?.destroy();
    this.canvasElement = undefined;
    globalThis.removeEventListener?.('beforeunload', this.beforeUnload);
    this.target.replaceChildren();
  }

  private warnsOnUnsavedChanges(): boolean { return this.options.warnOnUnsavedChanges ?? this.options.showSave !== false; }

  private supportsSurface(surface: string): boolean { return this.sport.surfaces.some(item => item.id === surface); }

  private render(data?: BoardDocument): void {
    this.stopPreview();
    this.flushNotes();
    this.canvasElement?.destroy();
    this.canvasElement = undefined;
    this.selectedId = null;
    this.draggedElement = null;
    this.notesHistoryOpen = false;
    this.propertyHistoryOpen = false;
    if (this.toastTimer) clearTimeout(this.toastTimer);
    mountEditorStyles();
    this.root = document.createElement('div');
    this.root.className = 'sb-editor';
    this.root.dataset.mobilePanel = 'board';
    this.target.replaceChildren(this.root);
    this.buildEditor(data);
    this.setDirty(false);
  }

  private buildEditor(data?: BoardDocument): void {
    this.root.innerHTML = `
      <header class="sb-editor__toolbar">
        <div class="sb-editor__surfaces"></div>
        <div class="sb-editor__actions">
          <button type="button" class="sb-editor__icon-button" data-action="undo">${ICONS.undo}</button>
          <button type="button" class="sb-editor__icon-button" data-action="redo">${ICONS.redo}</button>
          <button type="button" class="sb-editor__icon-button" data-action="delete">${ICONS.delete}</button>
          <button type="button" class="sb-editor__icon-button" data-action="clear">${ICONS.clear}</button>
        </div>
        <div class="sb-editor__toolbar-spacer"></div>
        <button type="button" class="sb-editor__preview-button" data-action="preview">${ICONS.play}<span></span></button>
        <button type="button" class="sb-editor__notes-button" data-action="notes">${ICONS.notes}<span></span><i aria-hidden="true"></i></button>
        <button type="button" class="sb-editor__icon-button sb-editor__help-button" data-action="help">${ICONS.help}</button>
        <button type="button" class="sb-editor__save" data-action="save">${ICONS.save}<span></span><i class="sb-editor__dirty-dot" aria-hidden="true"></i></button>
      </header>
      <div class="sb-editor__body">
        <aside class="sb-editor__toolbox"></aside>
        <section class="sb-editor__workspace">
          <input type="text" class="sb-editor__step-heading" data-step-field="heading" maxlength="120" hidden>
          <div class="sb-editor__board-frame">
            <div class="sb-editor__board" tabindex="0" role="application"></div>
            <button type="button" class="sb-editor__preview-stop" data-action="stop-preview" hidden><span></span></button>
          </div>
          <div class="sb-editor__steps" hidden>
            <div class="sb-editor__step-bar">
              <button type="button" class="sb-editor__icon-button sb-editor__step-nav" data-step-action="previous">${ICONS.left}</button>
              <strong class="sb-editor__step-position"></strong>
              <button type="button" class="sb-editor__icon-button sb-editor__step-nav" data-step-action="next">${ICONS.right}</button>
              <span class="sb-editor__step-tools">
                <button type="button" class="sb-editor__icon-button" data-step-action="earlier">${ICONS.left}</button>
                <button type="button" class="sb-editor__icon-button" data-step-action="later">${ICONS.right}</button>
                <button type="button" class="sb-editor__icon-button" data-step-action="delete">${ICONS.delete}</button>
                <button type="button" class="sb-editor__icon-button" data-step-action="insert">${ICONS.plus}</button>
              </span>
              <button type="button" class="sb-editor__icon-button sb-editor__step-toggle" data-step-action="toggle-list" aria-expanded="false">${ICONS.steps}</button>
              <input type="text" class="sb-editor__step-caption" data-step-field="caption" maxlength="120" hidden>
            </div>
            <ol class="sb-editor__step-list"></ol>
          </div>
        </section>
        <aside class="sb-editor__inspector">
          <section class="sb-editor__section"><h2 class="sb-editor__section-title" data-label="properties"></h2>
            <p class="sb-editor__empty" data-label="no-selection"></p>
            <div class="sb-editor__selection" hidden>
              <strong class="sb-editor__selection-name"></strong>
              <span class="sb-editor__selection-tools">
                <button type="button" class="sb-editor__icon-button" data-action="duplicate">${ICONS.duplicate}</button>
                <button type="button" class="sb-editor__icon-button" data-action="delete-selection">${ICONS.delete}</button>
              </span>
            </div>
            <fieldset class="sb-editor__fields" disabled hidden>
              <label class="sb-editor__field" data-field="number"><span></span><input type="number" min="0" max="99" step="1"></label>
              <label class="sb-editor__field" data-field="text"><span></span><textarea maxlength="500" rows="5"></textarea></label>
              <label class="sb-editor__field" data-field="movement-label"><span></span><input type="text" maxlength="60"></label>
              <label class="sb-editor__field" data-field="beat"><span></span><select></select></label>
              <label class="sb-editor__field" data-field="movement-type"><span></span><select>
                <option value="run"></option><option value="dribble"></option><option value="pass"></option>
              </select></label>
              <div class="sb-editor__field" data-field="color"><span></span><div class="sb-editor__color-picker"></div></div>
            </fieldset>
          </section>
          <section class="sb-editor__section sb-editor__route" data-section="route" hidden>
            <h2 class="sb-editor__section-title" data-label="route"></h2>
            <button type="button" class="sb-editor__secondary-button" data-action="add-waypoint"></button>
            <p class="sb-editor__hint"></p>
          </section>
          <section class="sb-editor__section sb-editor__sequence" data-section="sequence"></section>
        </aside>
      </div>
      <nav class="sb-editor__mobile-nav">
        <button type="button" data-panel="tools">${ICONS.tools}<span></span></button>
        <button type="button" data-panel="board" class="is-active">${ICONS.board}<span></span></button>
        <button type="button" data-panel="inspector">${ICONS.inspector}<span></span><i aria-hidden="true"></i></button>
      </nav>
      <div class="sb-editor__toast" aria-hidden="true" hidden></div>
      <div class="sb-editor__live" role="status" aria-live="polite" aria-atomic="true"></div>
      <div class="sb-editor__notes-overlay" hidden>
        <div class="sb-editor__notes-backdrop" data-action="close-notes" aria-hidden="true"></div>
        <aside class="sb-editor__notes-drawer" role="dialog" aria-modal="true" aria-labelledby="sb-editor-notes-title">
          <header>
            <h2 id="sb-editor-notes-title"></h2>
            <button type="button" class="sb-editor__icon-button" data-action="close-notes">${ICONS.close}</button>
          </header>
          <div class="sb-editor__notes-content"><textarea class="sb-editor__notes"></textarea></div>
          <footer><i aria-hidden="true"></i><span></span></footer>
        </aside>
      </div>
      <dialog class="sb-editor__help" aria-labelledby="sb-editor-help-title">
        <div class="sb-editor__help-card">
          <header><div><span class="sb-editor__help-eyebrow" data-help="eyebrow"></span><h2 id="sb-editor-help-title" data-help="title"></h2></div><button type="button" class="sb-editor__icon-button" data-action="close-help">${ICONS.close}</button></header>
          <p class="sb-editor__help-intro" data-help="intro"></p>
          <div class="sb-editor__help-grid">
            <section><h3 data-help="basics-title"></h3><ul><li data-help="select"></li><li data-help="add"></li><li data-help="move"></li><li data-help="zoom"></li></ul></section>
            <section class="sb-editor__help-gestures"><h3 data-help="gestures-title"></h3><ul><li data-help="gesture-select"></li><li data-help="gesture-zoom"></li><li data-help="gesture-curve"></li><li data-help="gesture-inspector"></li></ul></section>
            <section class="sb-editor__help-shortcuts"><h3 data-help="shortcuts-title"></h3><dl>
              <div><dt><kbd>⌘ / Ctrl</kbd><b>+</b><kbd>C</kbd></dt><dd data-help="copy"></dd></div>
              <div><dt><kbd>⌘ / Ctrl</kbd><b>+</b><kbd>V</kbd></dt><dd data-help="paste"></dd></div>
              <div><dt><kbd>⌘ / Ctrl</kbd><b>+</b><kbd>X</kbd></dt><dd data-help="cut"></dd></div>
              <div><dt><kbd>⌫</kbd></dt><dd data-help="delete"></dd></div>
              <div><dt><kbd>⌘ / Ctrl</kbd><b>+</b><kbd>Z</kbd></dt><dd data-help="undo"></dd></div>
              <div><dt><kbd>⌘ / Ctrl</kbd><b>+</b><kbd>⇧</kbd><b>+</b><kbd>Z</kbd></dt><dd data-help="redo"></dd></div>
              <div><dt><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd></dt><dd data-help="nudge"></dd></div>
              <div><dt><kbd>R</kbd><b>/</b><kbd>⇧</kbd><b>+</b><kbd>R</kbd></dt><dd data-help="rotate"></dd></div>
              <div data-help-row="save"><dt><kbd>⌘ / Ctrl</kbd><b>+</b><kbd>S</kbd></dt><dd data-help="save"></dd></div>
              <div><dt><kbd>Esc</kbd></dt><dd data-help="deselect"></dd></div>
              <div><dt><kbd>?</kbd></dt><dd data-help="shortcut-help"></dd></div>
            </dl></section>
            <section class="sb-editor__help-animate"><h3 data-help="animate-title"></h3><ul><li data-help="animate-beats"></li><li data-help="animate-order"></li><li data-help="animate-ball"></li><li data-help="animate-steps"></li><li data-help="animate-play"></li></ul></section>
          </div>
        </div>
      </dialog>`;

    this.boardHost = this.query<HTMLDivElement>('.sb-editor__board');
    this.applyMessages();
    if (this.options.showSave === false) this.query<HTMLButtonElement>('[data-action="save"]').hidden = true;
    this.renderSurfaceButtons(data?.surface.type ?? this.options.surface ?? this.sport.surfaces[0].id);
    this.renderToolbox();
    this.mountBoard(data);
    // Beats written for arrows that had none are not an edit of the coach's.
    this.quiet = true;
    try { this.adoptBeats(); } finally { this.quiet = false; }
    this.sequence = new SequencePanel(this.query<HTMLElement>('[data-section="sequence"]'), {
      messages: this.messages,
      document: () => this.board.getDocument(),
      ratio: () => this.surfaceRatio(),
      selectedId: () => this.selectedId,
      select: id => this.board.select(id),
      setBeats: (beats, message, still) => this.setBeats(beats, message, still),
      autoOrder: () => this.autoOrder(),
      play: beat => this.preview(beat)
    });
    this.sequence.render();
    this.populateNotes();
    this.bindEditorControls();
    this.updateSelection();
    this.renderSteps();
    this.updateGhost();
  }

  private mountBoard(data: BoardDocument | undefined): void {
    const surface = data?.surface.type ?? this.options.surface ?? this.sport.surfaces[0].id;
    defineSportsBoardViewerElement();
    this.canvasElement = document.createElement('sports-board-viewer') as SportsBoardViewerElement;
    this.boardHost.replaceChildren(this.canvasElement);
    this.canvas = this.canvasElement.mountCanvas({
      mode: 'editor',
      surface,
      data,
      snap: { grid: .025 },
      controls: true,
      locale: this.options.locale,
      messages: this.messages,
      registry: this.sport.createRegistry()
    });
    this.canvasElement.addEventListener('viewportchange', event => {
      this.dispatchEvent(new CustomEvent('viewportchange', { detail: (event as CustomEvent).detail }));
    });
    this.board = this.canvas.getBoard();
    // The board frame is the single tab stop of the board; the stage inside it is not a second one.
    this.board.container.tabIndex = -1;
    this.mountStepPlayButton();
    this.applySurfaceRatio(surface);
    this.board.addEventListener('change', event => {
      const detail = (event as CustomEvent<BoardChangeDetail>).detail;
      if (shouldRefreshColorPalette(detail)) this.renderColorPicker();
      if (this.player) this.stopPreview();
      if (detail.kind === 'content') this.sequence?.render();
      if (this.steps) {
        this.steps[this.activeStep].document = detail.document;
        // Notes change neither the court nor the players: no ghost or thumbnail to redraw.
        if (detail.kind !== 'meta') {
          this.updateGhost();
          this.scheduleThumbnails();
        }
      }
      this.updateToolbarState();
      if (!this.quiet) this.emitChange(detail.document);
    });
    this.board.addEventListener('waypointadd', () => this.setStatus(this.messages.waypointAddedHere, 'success'));
    this.board.addEventListener('waypointremove', (event) => {
      if ((event as CustomEvent<BoardWaypointDetail>).detail) this.setStatus(this.messages.waypointRemoved, 'info');
    });
    this.board.addEventListener('selectionchange', event => this.handleSelection((event as CustomEvent<{ selectedIds: string[] }>).detail.selectedIds[0] ?? null));
    this.board.addEventListener('beatbadgeactivate', event => this.cycleBeat((event as CustomEvent<BoardElementActivateDetail>).detail.elementId));
    this.board.addEventListener('elementactivate', event => this.openInspector((event as CustomEvent<BoardElementActivateDetail>).detail.elementId));
  }

  private renderSurfaceButtons(activeSurface: string): void {
    const container = this.query<HTMLDivElement>('.sb-editor__surfaces');
    container.replaceChildren();
    for (const surface of this.sport.surfaces) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `sb-editor__surface${surface.id === activeSurface ? ' is-active' : ''}`;
      button.setAttribute('aria-pressed', String(surface.id === activeSurface));
      button.textContent = surface.label;
      button.addEventListener('click', () => {
        if (surface.id === this.board.getDocument().surface.type) return;
        try {
          this.board.setSurface(surface.id);
          this.syncStepSurfaces(surface.id);
          this.applySurfaceRatio(surface.id);
          this.renderSurfaceButtons(surface.id);
          this.setStatus(this.message('surfaceActivated', { label: surface.label }), 'success');
        } catch (error) { this.setStatus((error as Error).message, 'error'); }
      });
      container.append(button);
    }
  }

  private renderToolbox(): void {
    const toolbox = this.query<HTMLElement>('.sb-editor__toolbox');
    toolbox.replaceChildren();
    const equipmentGroup = this.sport.groups.find(group => group.id === 'equipment' || group.id === 'objects')?.id;
    const generic = createCoreEditorTools(this.messages, equipmentGroup);
    const groups = [...this.sport.groups, ...generic.groups];
    const elements = [...this.sport.elements, ...generic.elements];
    const connectors = [...this.sport.connectors, ...generic.connectors];
    for (const group of groups) {
      const section = document.createElement('section');
      section.className = 'sb-editor__group';
      section.dataset.group = group.id;
      const title = document.createElement('h2');
      title.className = 'sb-editor__group-title';
      title.textContent = group.label;
      const tools = document.createElement('div');
      tools.className = group.layout === 'list' ? 'sb-editor__tool-list' : 'sb-editor__tool-grid';
      for (const tool of elements.filter(item => item.group === group.id)) tools.append(this.createToolButton(tool));
      for (const tool of connectors.filter(item => item.group === group.id)) tools.append(this.createToolButton(tool));
      section.append(title, tools);
      toolbox.append(section);
    }
  }

  private createToolButton(tool: EditorElementTool | EditorConnectorTool): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'sb-editor__tool';
    button.dataset.tool = tool.id;
    button.dataset.group = tool.group;
    if (!('target' in tool) && tool.type) button.dataset.elementType = tool.type;
    button.title = tool.description ?? tool.label;
    // Player tools only show a number: the name is what a screen reader says.
    button.setAttribute('aria-label', tool.description ?? tool.label);
    const icon = document.createElement('span');
    icon.className = 'sb-editor__tool-icon';
    icon.textContent = tool.icon;
    const label = document.createElement('span');
    label.className = 'sb-editor__tool-label';
    label.textContent = tool.label;
    button.append(icon, label);
    if (!('target' in tool)) {
      button.draggable = true;
      button.addEventListener('dragstart', event => {
        this.draggedElement = tool;
        button.classList.add('is-dragging');
        event.dataTransfer?.setData('application/x-sportsboard-element', tool.id);
        if (event.dataTransfer) event.dataTransfer.effectAllowed = 'copy';
        this.setStatus(this.message('dropElement', { label: tool.label.toLowerCase() }));
      });
      button.addEventListener('dragend', () => {
        this.draggedElement = null;
        button.classList.remove('is-dragging');
        this.query<HTMLDivElement>('.sb-editor__board-frame').classList.remove('is-drop-target');
      });
    }
    button.addEventListener('click', () => {
      try {
        if ('target' in tool) this.addConnector(tool);
        else this.addElement(tool, this.freeSpot({ x: .5, y: .5 }), true);
        this.showMobilePanel('board');
        this.focusBoard();
      } catch (error) { this.setStatus((error as Error).message, 'error'); }
    });
    return button;
  }

  private bindEditorControls(): void {
    this.boardHost.addEventListener('pointerdown', () => this.focusBoard(), { capture: true });
    this.boardHost.addEventListener('dragover', event => {
      if (!this.draggedElement) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
      this.query<HTMLDivElement>('.sb-editor__board-frame').classList.add('is-drop-target');
    });
    this.boardHost.addEventListener('dragleave', () => this.query<HTMLDivElement>('.sb-editor__board-frame').classList.remove('is-drop-target'));
    this.boardHost.addEventListener('drop', event => this.handleElementDrop(event));
    this.query<HTMLButtonElement>('[data-action="undo"]').addEventListener('click', () => this.history('undo'));
    this.query<HTMLButtonElement>('[data-action="redo"]').addEventListener('click', () => this.history('redo'));
    this.query<HTMLButtonElement>('[data-action="delete"]').addEventListener('click', () => this.deleteSelection());
    this.query<HTMLButtonElement>('[data-action="delete-selection"]').addEventListener('click', () => this.deleteSelection());
    this.query<HTMLButtonElement>('[data-action="duplicate"]').addEventListener('click', () => this.duplicateSelection());
    this.query<HTMLButtonElement>('[data-action="clear"]').addEventListener('click', () => this.clearBoard());
    this.query<HTMLButtonElement>('[data-action="save"]').addEventListener('click', () => this.save());
    this.query<HTMLButtonElement>('[data-action="notes"]').addEventListener('click', () => this.openNotes());
    this.root.querySelectorAll<HTMLElement>('[data-action="close-notes"]').forEach(element => element.addEventListener('click', () => this.closeNotes()));
    this.query<HTMLButtonElement>('[data-action="help"]').addEventListener('click', () => this.openHelp());
    this.query<HTMLButtonElement>('[data-action="close-help"]').addEventListener('click', () => this.closeHelp());
    this.query<HTMLButtonElement>('[data-action="add-waypoint"]').addEventListener('click', () => this.addWaypoint());
    this.query<HTMLButtonElement>('[data-action="preview"]').addEventListener('click', () => this.player ? this.stopPreview() : this.playsAll() ? this.playAll() : this.preview());
    this.query<HTMLButtonElement>('[data-action="stop-preview"]').addEventListener('click', () => this.stopPreview());
    this.query<HTMLSelectElement>('[data-field="beat"] select').addEventListener('change', event => {
      event.stopPropagation();
      if (!this.selectedId) return;
      const id = this.selectedId;
      const document = this.board.getDocument();
      const element = document.elements.find(item => item.id === id);
      if (!element) return;
      const beats = resolveBeats(document, { ratio: this.surfaceRatio() });
      const value = Number((event.currentTarget as HTMLSelectElement).value);
      const wasStill = isStill(element);
      if (value === 0) {
        if (wasStill) return;
        beats.delete(id);
        this.setBeats(compactBeats(beats), this.messages.notAnimatedUpdated, { id, still: true });
        return;
      }
      beats.set(id, value);
      this.setBeats(compactBeats(beats), this.messages.beatUpdated, wasStill ? { id, still: false } : undefined);
    });
    this.query<HTMLDialogElement>('.sb-editor__help').addEventListener('click', event => {
      if (event.target === event.currentTarget) this.closeHelp();
    });
    this.query<HTMLElement>('.sb-editor__mobile-nav').addEventListener('click', event => {
      const button = (event.target as Element).closest<HTMLButtonElement>('[data-panel]');
      if (button) this.showMobilePanel(button.dataset.panel as MobilePanel);
    });
    this.root.addEventListener('keydown', event => this.handleShortcut(event), { capture: true });
    this.root.addEventListener('keyup', event => {
      // The Space that stopped a preview must not also press the focused button.
      if (event.key === ' ' && this.swallowSpaceUp) { event.preventDefault(); event.stopPropagation(); this.swallowSpaceUp = false; }
    }, { capture: true });
    this.query<HTMLElement>('[data-field="number"]').querySelector('input')!.addEventListener('input', event => this.updateNumber(event));
    const text = this.query<HTMLTextAreaElement>('[data-field="text"] textarea');
    text.addEventListener('input', event => this.updateText(event));
    text.addEventListener('blur', () => this.finishPropertyInput(this.messages.textUpdated));
    const movementLabel = this.query<HTMLInputElement>('[data-field="movement-label"] input');
    movementLabel.addEventListener('input', event => this.updateMovementLabel(event));
    movementLabel.addEventListener('blur', () => this.finishPropertyInput(this.messages.movementUpdated));
    this.query<HTMLSelectElement>('[data-field="movement-type"] select').addEventListener('change', event => {
      // The editor's public `change` event carries a document. Do not let the
      // native select event escape the light-DOM component with the same name.
      event.stopPropagation();
      this.updateMovementType(event);
    });
    const steps = this.query<HTMLElement>('.sb-editor__steps');
    steps.addEventListener('click', event => this.handleStepClick(event));
    const caption = this.query<HTMLInputElement>('[data-step-field="caption"]');
    caption.addEventListener('input', () => this.updateStepCaption(caption.value));
    caption.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); caption.value = this.renameFrom; this.updateStepCaption(caption.value); this.finishRename(); }
      else if (event.key === 'Enter') { event.preventDefault(); this.finishRename(); }
    });
    caption.addEventListener('blur', () => this.finishRename(false));
    steps.addEventListener('dblclick', event => {
      const card = (event.target as Element).closest<HTMLElement>('[data-step]');
      if (card) this.startRename();
    });
    const heading = this.query<HTMLInputElement>('[data-step-field="heading"]');
    heading.addEventListener('input', () => this.updateStepCaption(heading.value));
    heading.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); this.focusBoard(); } });
    heading.addEventListener('change', event => event.stopPropagation());
    caption.addEventListener('change', event => event.stopPropagation());
    const notes = this.query<HTMLTextAreaElement>('.sb-editor__notes');
    notes.addEventListener('input', () => this.flushNotes());
    notes.addEventListener('blur', () => { this.notesHistoryOpen = false; });
  }

  private handleElementDrop(event: DragEvent): void {
    if (!this.draggedElement) return;
    event.preventDefault();
    const tool = this.draggedElement;
    this.draggedElement = null;
    this.query<HTMLDivElement>('.sb-editor__board-frame').classList.remove('is-drop-target');
    try { this.addElement(tool, this.normalizedPoint(event.clientX, event.clientY)); }
    catch (error) { this.setStatus((error as Error).message, 'error'); }
  }

  private addElement(tool: EditorElementTool, point: Point, attachToSelection = false): void {
    const created = tool.create(point, this.board);
    const selected = attachToSelection && this.selectedId
      ? this.board.getDocument().elements.find(element => element.id === this.selectedId)
      : undefined;
    const added = this.board.add(attachToSelectedMagnetTarget(created, selected, this.board.registry));
    this.board.select(added.id);
    this.setStatus(this.message('elementAdded', { label: tool.label }), 'success');
  }

  private addConnector(tool: EditorConnectorTool): void {
    const center = this.freeSpot({ x: .5, y: .5 });
    const length = Math.max(.05, Math.min(.6, tool.defaultLength ?? .24));
    const preferred = tool.defaultDirection ?? { x: 0, y: -1 };
    const preferredLength = Math.hypot(preferred.x, preferred.y) || 1;
    const fallbackDirection = { x: preferred.x / preferredLength, y: preferred.y / preferredLength };
    const selected = this.selectedId ? this.board.getDocument().elements.find(element => element.id === this.selectedId) : undefined;
    const selectedDefinition = selected ? this.board.registry.getElement(selected.type) : undefined;
    const source = tool.target !== 'point' && selected
      && selected.x !== undefined
      && selected.y !== undefined
      && selectedDefinition?.layer !== 'connectors'
      && selectedDefinition?.connectable !== false
      ? selected
      : undefined;
    if (tool.target === 'element' && !source) throw new Error(this.message('connectorNeedsSelection', { label: tool.label.toLowerCase() }));

    let from: Endpoint;
    let to: Endpoint;
    if (source) {
      from = { element: source.id };
      const dx = center.x - source.x!;
      const dy = center.y - source.y!;
      const distance = Math.hypot(dx, dy);
      const direction = distance > .08 ? { x: dx / distance, y: dy / distance } : fallbackDirection;
      to = {
        x: Math.max(0, Math.min(1, source.x! + direction.x * length)),
        y: Math.max(0, Math.min(1, source.y! + direction.y * length))
      };
    } else {
      from = { x: center.x - fallbackDirection.x * length / 2, y: center.y - fallbackDirection.y * length / 2 };
      to = { x: center.x + fallbackDirection.x * length / 2, y: center.y + fallbackDirection.y * length / 2 };
    }

    const added = this.board.add(tool.create(from, to));
    this.adoptBeats(added.id);
    this.board.select(added.id);
    this.setStatus(this.message(source ? 'connectorAddedFromSelection' : 'connectorAddedAtCenter', { label: tool.label }), 'success');
  }

  /** Near the given point, but never on top of an element already there. */
  private freeSpot(preferred: Point): Point {
    return findFreeSpot(this.board.getDocument(), preferred, this.surfaceRatio(), type => this.board.registry.getElement(type).layer === 'connectors' || this.board.registry.getElement(type).transformable === false);
  }

  /** Every step of a sequence is drawn on the same court. */
  private syncStepSurfaces(surface: string): void {
    this.steps?.forEach((step, index) => {
      if (index !== this.activeStep && step.document.surface.type !== surface) step.document = { ...step.document, surface: { type: surface } };
    });
  }

  private normalizedPoint(clientX: number, clientY: number): Point {
    return this.board.clientToBoardPoint(clientX, clientY);
  }

  private handleSelection(targetId: string | null): void {
    this.propertyHistoryOpen = false;
    this.selectedId = targetId;
    this.updateSelection();
  }

  private openInspector(elementId: string): void {
    this.selectedId = elementId;
    this.updateSelection();
    this.showMobilePanel('inspector');
    const element = this.board.getDocument().elements.find(item => item.id === elementId);
    const selector = element?.type === CoreElements.text || element?.type === CoreElements.marker
      ? '[data-field="text"] textarea'
      : element?.type === CoreElements.connector ? '[data-field="movement-label"] input' : undefined;
    if (!selector) return;
    requestAnimationFrame(() => {
      const input = this.root.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector);
      if (!input || input.closest<HTMLElement>('.sb-editor__field')?.hidden) return;
      input.focus({ preventScroll: true });
      input.select();
    });
  }

  private updateSelection(): void {
    const fields = this.query<HTMLFieldSetElement>('.sb-editor__fields');
    const element = this.selectedId ? this.board.getDocument().elements.find(item => item.id === this.selectedId) : undefined;
    const selection = this.query<HTMLElement>('.sb-editor__selection');
    const empty = this.query<HTMLElement>('[data-label="no-selection"]');
    this.updateToolbarState();
    if (!element) {
      this.selectedId = null;
      this.root.dataset.hasSelection = 'false';
      fields.disabled = true;
      fields.hidden = true;
      selection.hidden = true;
      empty.hidden = false;
      this.query<HTMLElement>('[data-section="route"]').hidden = true;
      this.query<HTMLElement>('[data-field="text"]').hidden = true;
      this.query<HTMLElement>('[data-field="movement-label"]').hidden = true;
      this.query<HTMLElement>('[data-field="movement-type"]').hidden = true;
      this.query<HTMLElement>('[data-field="beat"]').hidden = true;
      this.sequence?.render();
      this.renderColorPicker();
      return;
    }
    this.root.dataset.hasSelection = 'true';
    fields.disabled = false;
    fields.hidden = false;
    selection.hidden = false;
    empty.hidden = true;
    this.query<HTMLElement>('.sb-editor__selection-name').textContent = this.elementLabel(element);
    this.query<HTMLElement>('[data-section="route"]').hidden = this.board.registry.getElement(element.type).layer !== 'connectors';
    const numberField = this.query<HTMLElement>('[data-field="number"]');
    numberField.hidden = element.data?.number === undefined;
    numberField.querySelector('input')!.value = element.data?.number === undefined ? '' : String(element.data.number);
    const textField = this.query<HTMLElement>('[data-field="text"]');
    const textEditable = element.type === CoreElements.text || element.type === CoreElements.marker;
    textField.hidden = !textEditable;
    const textInput = textField.querySelector<HTMLTextAreaElement>('textarea')!;
    const marker = element.type === CoreElements.marker;
    textField.classList.toggle('is-marker', marker);
    textInput.maxLength = marker ? 3 : 500;
    textInput.rows = marker ? 1 : 5;
    textInput.value = textEditable ? String(element.data?.text ?? '') : '';
    const movement = typeof element.data?.movement === 'string' ? element.data.movement : '';
    const movementLabelField = this.query<HTMLElement>('[data-field="movement-label"]');
    movementLabelField.hidden = element.type !== CoreElements.connector;
    movementLabelField.querySelector<HTMLInputElement>('input')!.value = element.type === CoreElements.connector ? String(element.data?.label ?? '') : '';
    this.updateBeatField(element);
    this.sequence?.render();
    const movementTypeField = this.query<HTMLElement>('[data-field="movement-type"]');
    movementTypeField.hidden = !['run', 'dribble', 'pass'].includes(movement);
    if (!movementTypeField.hidden) movementTypeField.querySelector<HTMLSelectElement>('select')!.value = movement;
    const elementColor = String(element.style?.color ?? this.defaultColor(element));
    this.selectedColor = isColor(elementColor) ? elementColor : this.defaultColor(element);
    this.renderColorPicker();
  }

  private addWaypoint(): void {
    if (!this.selectedId) return;
    try {
      const element = this.board.addWaypoint(this.selectedId);
      this.updateSelection();
      // The new handle is on the board, which the inspector replaces on small screens.
      this.showMobilePanel('board');
      this.setStatus(this.message('waypointsAdded', { count: element.waypoints?.length ?? 0 }), 'success');
    } catch (error) { this.setStatus((error as Error).message, 'error'); }
  }

  /** What the inspector calls the selected element: "Attacker 1", "Cone", "Pass". */
  private elementLabel(element: BoardElement): string {
    const movement = typeof element.data?.movement === 'string' ? element.data.movement : undefined;
    if (element.type === CoreElements.connector || movement) {
      const tool = [...this.sport.connectors, ...createCoreEditorTools(this.messages).connectors].find(item => item.id === movement);
      return tool?.label ?? this.messages.actionSomeone;
    }
    const tools = [...this.sport.elements, ...createCoreEditorTools(this.messages).elements].filter(item => item.type === element.type);
    const number = element.data?.number;
    const numbered = number === undefined ? undefined : tools.find(item => item.description?.includes(String(number)));
    if (numbered?.description) return numbered.description;
    const label = tools[0]?.label ?? element.type.split('.').at(-1) ?? element.type;
    return number === undefined ? label : `${label} ${number}`;
  }

  /** Undo, redo, delete and clear look unavailable when they would do nothing. */
  private updateToolbarState(): void {
    if (!this.root || !this.board) return;
    const set = (action: string, disabled: boolean): void => {
      const button = this.root.querySelector<HTMLButtonElement>(`[data-action="${action}"]`);
      if (button) button.disabled = disabled;
    };
    set('undo', !this.board.canUndo());
    set('redo', !this.board.canRedo());
    set('delete', !this.selectedId);
    set('clear', !this.board.getDocument().elements.length);
  }

  private defaultColor(element: BoardElement): string {
    const registeredColor = this.board.registry.getElement(element.type).defaults?.style?.color;
    if (typeof registeredColor === 'string' && isColor(registeredColor)) return registeredColor;
    if (element.type.endsWith('.defender')) return '#dc2626';
    if (element.type.endsWith('.coach')) return '#0f172a';
    if (element.type.endsWith('.cone') || element.type.endsWith('.ball')) return '#f97316';
    if (element.type.endsWith('.ladder')) return '#facc15';
    return '#2563eb';
  }

  private updateNumber(event: Event): void {
    if (!this.selectedId) return;
    const input = event.currentTarget as HTMLTextAreaElement;
    if (input.value === '' || !input.validity.valid) return;
    const element = this.board.getDocument().elements.find(item => item.id === this.selectedId);
    if (!element || element.data?.number === undefined) return;
    try {
      this.board.update(this.selectedId, { data: { ...element.data, number: Number(input.value) } });
      this.updateSelection();
      this.setStatus(this.messages.numberUpdated, 'success');
    } catch (error) { this.setStatus((error as Error).message, 'error'); }
  }

  private updateText(event: Event): void {
    if (!this.selectedId) return;
    const input = event.currentTarget as HTMLInputElement;
    const element = this.board.getDocument().elements.find(item => item.id === this.selectedId);
    if (!element || (element.type !== CoreElements.text && element.type !== CoreElements.marker)) return;
    try {
      const value = element.type === CoreElements.marker ? input.value.replace(/\s+/g, '').slice(0, 3) : input.value;
      if (input.value !== value) input.value = value;
      this.board.update(this.selectedId, { data: { ...element.data, text: value } }, { recordHistory: !this.propertyHistoryOpen });
      this.propertyHistoryOpen = true;
    } catch (error) { this.setStatus((error as Error).message, 'error'); }
  }

  private updateMovementLabel(event: Event): void {
    if (!this.selectedId) return;
    const input = event.currentTarget as HTMLInputElement;
    const element = this.board.getDocument().elements.find(item => item.id === this.selectedId);
    if (!element || element.type !== CoreElements.connector) return;
    try {
      this.board.update(this.selectedId, { data: { ...element.data, label: input.value } }, { recordHistory: !this.propertyHistoryOpen });
      this.propertyHistoryOpen = true;
    } catch (error) { this.setStatus((error as Error).message, 'error'); }
  }

  private finishPropertyInput(message: string): void {
    if (this.propertyHistoryOpen) this.setStatus(message, 'success');
    this.propertyHistoryOpen = false;
  }

  private updateMovementType(event: Event): void {
    if (!this.selectedId) return;
    const movement = (event.currentTarget as HTMLSelectElement).value as ConvertibleMovement;
    if (!['run', 'dribble', 'pass'].includes(movement)) return;
    const element = this.board.getDocument().elements.find(item => item.id === this.selectedId);
    if (!element || element.type !== CoreElements.connector) return;
    try {
      this.board.update(this.selectedId, movementConversionPatch(element, movement));
      this.updateSelection();
      this.setStatus(this.messages.movementUpdated, 'success');
    } catch (error) { this.setStatus((error as Error).message, 'error'); }
  }

  private duplicateSelection(): void {
    const clipboard = this.clipboard;
    const count = this.pasteCount;
    if (!this.copySelection(false)) return this.setStatus(this.messages.selectionRequired, 'error');
    this.pasteSelection(this.messages.duplicated);
    // Duplicating leaves what the coach copied in the clipboard.
    if (clipboard) { this.clipboard = clipboard; this.pasteCount = count; }
  }

  private deleteSelection(): void {
    if (!this.selectedId) return this.setStatus(this.messages.selectionRequired, 'error');
    try {
      this.board.remove(this.selectedId);
      this.selectedId = null;
      this.updateSelection();
      this.setStatus(this.messages.elementDeleted, 'success');
    } catch (error) { this.setStatus((error as Error).message, 'error'); }
  }

  private copySelection(announce = true): boolean {
    if (!this.selectedId) {
      if (announce) this.setStatus(this.messages.selectionRequired, 'error');
      return false;
    }
    const document = this.board.getDocument();
    const element = document.elements.find(item => item.id === this.selectedId);
    if (!element) return false;
    this.clipboard = { element: clone(element), document };
    this.pasteCount = 0;
    if (announce) this.setStatus(this.messages.copied, 'success');
    return true;
  }

  private cutSelection(): void {
    if (!this.copySelection(false) || !this.selectedId) return this.setStatus(this.messages.selectionRequired, 'error');
    this.board.remove(this.selectedId);
    this.selectedId = null;
    this.updateSelection();
    this.setStatus(this.messages.cut, 'success');
  }

  private pasteSelection(message = this.messages.pasted): void {
    if (!this.clipboard) return this.setStatus(this.messages.clipboardEmpty, 'error');
    try {
      this.pasteCount += 1;
      const added = this.board.add(createClipboardElement(this.clipboard.element, this.clipboard.document, .025 * this.pasteCount));
      this.board.select(added.id);
      this.showMobilePanel('board');
      this.focusBoard();
      this.setStatus(message, 'success');
    } catch (error) { this.setStatus((error as Error).message, 'error'); }
  }

  private handleShortcut(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    const editingText = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement || target?.isContentEditable;
    const command = event.metaKey || event.ctrlKey;
    const key = event.key.toLowerCase();
    const helpDialog = this.query<HTMLDialogElement>('.sb-editor__help');
    const notesOpen = !this.query<HTMLElement>('.sb-editor__notes-overlay').hidden;

    if (command && key === 's' && !event.altKey) {
      // Without its own Save button the editor leaves ⌘S to the host page, which saves its way.
      if (this.options.showSave === false) return;
      // The browser's « Save page » is never what a coach means here.
      event.preventDefault();
      event.stopPropagation();
      this.save();
      return;
    }
    // Help and notes are modal: the hidden board must not react to Backspace or ⌘Z typed there.
    if (helpDialog.open || notesOpen) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (notesOpen) this.closeNotes(); else this.closeHelp();
      }
      return;
    }
    if (!editingText && event.key === '?') {
      event.preventDefault();
      event.stopPropagation();
      this.openHelp();
      return;
    }
    if (this.player) {
      if (event.key === 'Escape' || event.key === ' ') {
        event.preventDefault();
        event.stopPropagation();
        this.swallowSpaceUp = event.key === ' ';
        this.stopPreview();
      }
      return;
    }
    if (event.key === 'Escape') {
      if (!editingText) this.board.clearSelection();
      return;
    }
    if (editingText) return;

    if (command && ['c', 'v', 'x', 'z', 'y'].includes(key)) {
      event.preventDefault();
      event.stopPropagation();
      if (key === 'c') this.copySelection();
      if (key === 'v') this.pasteSelection();
      if (key === 'x') this.cutSelection();
      if (key === 'z') this.history(event.shiftKey ? 'redo' : 'undo');
      if (key === 'y') this.history('redo');
      return;
    }
    const arrow = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[event.key];
    if (!command && !event.altKey && arrow && this.selectedId && this.board.getPermissions().move) {
      const element = this.board.getDocument().elements.find(item => item.id === this.selectedId);
      if (element && typeof element.x === 'number' && typeof element.y === 'number' && !element.attachment) {
        event.preventDefault();
        event.stopPropagation();
        const step = event.shiftKey ? .05 : .01;
        const clamp = (value: number): number => Math.max(0, Math.min(1, Math.round(value * 1000) / 1000));
        try { this.board.update(element.id, { x: clamp(element.x + arrow[0] * step), y: clamp(element.y + arrow[1] * step) }); }
        catch (error) { this.setStatus((error as Error).message, 'error'); }
      }
      return;
    }
    if (!command && !event.altKey && key === 'r' && this.selectedId && this.board.getPermissions().rotate) {
      const element = this.board.getDocument().elements.find(item => item.id === this.selectedId);
      if (element && this.board.registry.getElement(element.type).transformable !== false) {
        event.preventDefault();
        event.stopPropagation();
        try {
          this.board.update(element.id, { rotation: steppedRotation(element.rotation, event.shiftKey ? -1 : 1) });
        } catch (error) { this.setStatus((error as Error).message, 'error'); }
      }
      return;
    }
    if ((event.key === 'Delete' || event.key === 'Backspace') && this.selectedId) {
      event.preventDefault();
      event.stopPropagation();
      this.deleteSelection();
    }
  }

  private focusBoard(): void {
    this.boardHost.focus({ preventScroll: true });
  }

  private showMobilePanel(panel: MobilePanel): void {
    this.root.dataset.mobilePanel = panel;
    this.root.querySelectorAll<HTMLButtonElement>('.sb-editor__mobile-nav [data-panel]').forEach(button => {
      const active = button.dataset.panel === panel;
      button.classList.toggle('is-active', active);
      if (active) button.setAttribute('aria-current', 'true'); else button.removeAttribute('aria-current');
    });
    if (panel === 'board') requestAnimationFrame(() => this.focusBoard());
  }

  private openHelp(): void {
    const dialog = this.query<HTMLDialogElement>('.sb-editor__help');
    if (!this.query<HTMLElement>('.sb-editor__notes-overlay').hidden) return;
    if (!dialog.open) dialog.showModal();
  }

  private closeHelp(refocus = true): void {
    const dialog = this.query<HTMLDialogElement>('.sb-editor__help');
    if (!dialog.open) return;
    dialog.close();
    if (refocus) this.query<HTMLButtonElement>('[data-action="help"]').focus({ preventScroll: true });
  }

  private setBackgroundInert(inert: boolean): void {
    for (const selector of ['.sb-editor__toolbar', '.sb-editor__body', '.sb-editor__mobile-nav']) {
      this.root.querySelector<HTMLElement>(selector)?.toggleAttribute('inert', inert);
    }
  }

  private openNotes(): void {
    const overlay = this.query<HTMLElement>('.sb-editor__notes-overlay');
    if (!overlay.hidden) return;
    this.closeHelp(false);
    overlay.hidden = false;
    this.root.dataset.notesOpen = 'true';
    // Tab stays in the drawer: the rest of the editor is out of reach while it is open.
    this.setBackgroundInert(true);
    this.query<HTMLButtonElement>('[data-action="notes"]').setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => this.query<HTMLTextAreaElement>('.sb-editor__notes').focus({ preventScroll: true }));
  }

  private closeNotes(): void {
    const overlay = this.query<HTMLElement>('.sb-editor__notes-overlay');
    if (overlay.hidden) return;
    this.flushNotes();
    this.notesHistoryOpen = false;
    overlay.hidden = true;
    delete this.root.dataset.notesOpen;
    this.setBackgroundInert(false);
    const button = this.query<HTMLButtonElement>('[data-action="notes"]');
    button.setAttribute('aria-expanded', 'false');
    button.focus({ preventScroll: true });
  }

  private history(direction: 'undo' | 'redo'): void {
    try {
      const changed = direction === 'undo' ? this.board.undo() : this.board.redo();
      this.selectedId = null;
      this.updateSelection();
      const surface = this.board.getDocument().surface.type;
      // Undoing a court change puts every step back on the same court.
      this.syncStepSurfaces(surface);
      this.applySurfaceRatio(surface);
      this.renderSurfaceButtons(surface);
      this.populateNotes();
      this.notesHistoryOpen = false;
      this.setStatus(changed ? (direction === 'undo' ? this.messages.actionUndone : this.messages.actionRedone) : this.messages.noActionAvailable, changed ? 'success' : 'info');
    } catch (error) { this.setStatus((error as Error).message, 'error'); }
  }

  private clearBoard(): void {
    if (!this.board.getDocument().elements.length) return this.setStatus(this.messages.boardAlreadyEmpty, 'info');
    if (typeof window.confirm === 'function' && !window.confirm(this.messages.clearBoardConfirm)) return;
    try {
      const changed = this.board.clear();
      this.selectedId = null;
      this.updateSelection();
      this.setStatus(changed ? this.messages.boardCleared : this.messages.boardAlreadyEmpty, changed ? 'success' : 'info');
    } catch (error) { this.setStatus((error as Error).message, 'error'); }
  }

  private syncMeta(recordHistory: boolean): boolean {
    const current = this.board.getDocument();
    const { title: _discardedTitle, ...existingMeta } = current.meta ?? {};
    const notes = this.query<HTMLTextAreaElement>('.sb-editor__notes').value;
    // No notes typed and none stored: reading the document must not change it.
    if (!notes && !current.meta?.notes) return false;
    const meta = { ...existingMeta, notes };
    if (JSON.stringify(current.meta ?? {}) === JSON.stringify(meta)) return false;
    this.board.setMeta(meta, { recordHistory });
    return true;
  }

  private flushNotes(): void {
    if (!this.board || !this.root?.querySelector('.sb-editor__notes')) return;
    const changed = this.syncMeta(!this.notesHistoryOpen);
    if (changed) this.notesHistoryOpen = true;
    this.updateNotesIndicator();
  }

  private populateNotes(): void {
    const meta = this.board.getDocument().meta;
    this.query<HTMLTextAreaElement>('.sb-editor__notes').value = meta?.notes ?? '';
    this.updateNotesIndicator();
  }

  private updateNotesIndicator(): void {
    const hasNotes = this.query<HTMLTextAreaElement>('.sb-editor__notes').value.trim().length > 0;
    this.query<HTMLButtonElement>('[data-action="notes"]').dataset.hasNotes = String(hasNotes);
  }

  private applySurfaceRatio(surface: string): void {
    this.root.style.setProperty('--sb-surface-ratio', String(this.board.registry.getSurface(surface).ratio));
  }

  private save(): void {
    this.flushNotes();
    const document = this.board.getDocument();
    const detail: EditorSaveDetail = { document, sequence: this.steps ? this.getSequence() : undefined, json: this.toJSON(true) };
    this.options.onSave?.(document);
    this.dispatchEvent(new CustomEvent<EditorSaveDetail>('save', { detail }));
    this.setDirty(false);
    this.setStatus(this.messages.boardReadyToSave, 'success');
  }

  private renderColorPicker(): void {
    const picker = this.query<HTMLDivElement>('.sb-editor__color-picker');
    picker.replaceChildren();
    const palette = (this.options.colorPalette ?? [...DEFAULT_COLORS]).map(color => ({ ...color }));
    // Board colors already in the palette would show twice.
    const documentColors = uniqueColors(this.board.getDocument().elements.map(element => String(element.style?.color ?? this.defaultColor(element))).filter(isColor).map(value => ({ value, label: value })), palette.map(color => color.value));
    const sections: Array<{ label: string; colors: Array<{ value: string; label: string }> }> = [
      { label: this.messages.palette, colors: palette },
      { label: this.messages.documentColors, colors: documentColors }
    ];
    for (const section of sections) {
      if (!section.colors.length) continue;
      const wrapper = document.createElement('div');
      wrapper.className = 'sb-editor__color-section';
      const label = document.createElement('small');
      label.textContent = section.label;
      const colors = document.createElement('div');
      colors.className = 'sb-editor__color-list';
      for (const color of section.colors) {
        const button = document.createElement('button');
        button.type = 'button';
        const active = color.value.toLowerCase() === this.selectedColor.toLowerCase();
        button.className = `sb-editor__color${active ? ' is-active' : ''}`;
        button.setAttribute('aria-pressed', String(active));
        button.style.setProperty('--sb-color', color.value);
        button.title = `${color.label} · ${color.value}`;
        button.setAttribute('aria-label', this.message('colorOption', { label: color.label }));
        button.addEventListener('click', () => this.applyColor(color.value));
        colors.append(button);
      }
      wrapper.append(label, colors);
      picker.append(wrapper);
    }
  }

  private applyColor(color: string): void {
    if (!this.selectedId || !isColor(color)) return;
    const element = this.board.getDocument().elements.find(item => item.id === this.selectedId);
    if (!element) return;
    try {
      this.selectedColor = color;
      this.board.update(this.selectedId, { style: { ...element.style, color } });
      this.setStatus(this.messages.colorUpdated, 'success');
    } catch (error) { this.setStatus((error as Error).message, 'error'); }
  }

  private setStatus(message: string, tone: 'info' | 'success' | 'error' = 'info'): void {
    const toast = this.root?.querySelector<HTMLDivElement>('.sb-editor__toast');
    if (toast) {
      if (this.toastTimer) clearTimeout(this.toastTimer);
      toast.textContent = message;
      toast.dataset.tone = tone;
      toast.hidden = false;
      // An error stays long enough to be read.
      this.toastTimer = setTimeout(() => { toast.hidden = true; }, tone === 'error' ? 6000 : 2600);
    }
    // The live region is always in the page: screen readers miss text put in a region that was just shown.
    const live = this.root?.querySelector<HTMLDivElement>('.sb-editor__live');
    if (live) {
      live.textContent = '';
      requestAnimationFrame(() => { live.textContent = message; });
    }
    this.dispatchEvent(new CustomEvent('status', { detail: { message, tone } }));
  }

  private applyMessages(): void {
    this.query<HTMLDivElement>('.sb-editor__surfaces').ariaLabel = this.messages.surfaceLabel;
    this.query<HTMLElement>('.sb-editor__toolbox').ariaLabel = this.messages.toolboxLabel;
    this.query<HTMLElement>('.sb-editor__inspector').ariaLabel = this.messages.inspectorLabel;
    this.query<HTMLElement>('.sb-editor__mobile-nav').ariaLabel = this.messages.mobileNavigation;
    this.query<HTMLElement>('[data-label="properties"]').textContent = this.messages.properties;
    this.query<HTMLElement>('[data-label="no-selection"]').textContent = this.messages.noSelection;
    this.boardHost.ariaLabel = this.messages.boardLabel;
    for (const [action, label] of [['duplicate', this.messages.duplicate], ['delete-selection', this.messages.deleteSelection]] as const) {
      const button = this.query<HTMLButtonElement>(`[data-action="${action}"]`);
      button.title = button.ariaLabel = label;
    }
    this.query<HTMLElement>('[data-help-row="save"]').hidden = this.options.showSave === false;
    this.query<HTMLElement>('[data-label="route"]').textContent = this.messages.route;
    this.query<HTMLElement>('[data-field="number"] span').textContent = this.messages.number;
    this.query<HTMLElement>('[data-field="text"] span').textContent = this.messages.textValue;
    this.query<HTMLElement>('[data-field="movement-label"] span').textContent = this.messages.movementLabel;
    this.query<HTMLInputElement>('[data-field="movement-label"] input').placeholder = this.messages.movementLabelPlaceholder;
    this.query<HTMLElement>('[data-field="movement-type"] span').textContent = this.messages.movementType;
    this.query<HTMLElement>('[data-field="beat"] span').textContent = this.messages.beat;
    this.labelPreviewButton();
    this.query<HTMLElement>('[data-action="stop-preview"] span').textContent = this.messages.previewStop;
    this.query<HTMLElement>('.sb-editor__steps').ariaLabel = this.messages.steps;
    const caption = this.query<HTMLInputElement>('[data-step-field="caption"]');
    caption.placeholder = this.messages.stepCaptionPlaceholder;
    caption.ariaLabel = this.messages.stepCaption;
    const heading = this.query<HTMLInputElement>('[data-step-field="heading"]');
    heading.placeholder = this.messages.stepCaptionPlaceholder;
    heading.ariaLabel = heading.title = this.messages.stepCaption;
    for (const [action, label] of [['earlier', this.messages.moveStepEarlier], ['later', this.messages.moveStepLater], ['delete', this.messages.deleteStep], ['insert', this.messages.insertStep], ['previous', this.messages.previousStep], ['next', this.messages.nextStep], ['toggle-list', this.messages.showSteps]] as const) {
      const button = this.query<HTMLButtonElement>(`[data-step-action="${action}"]`);
      button.title = button.ariaLabel = label;
    }
    for (const [value, label] of [
      ['run', this.messages.movementRun],
      ['dribble', this.messages.movementDribble],
      ['pass', this.messages.movementPass]
    ] as const) this.query<HTMLOptionElement>(`[data-field="movement-type"] option[value="${value}"]`).textContent = label;
    this.query<HTMLElement>('[data-field="color"] > span').textContent = this.messages.color;
    this.query<HTMLButtonElement>('[data-action="add-waypoint"]').textContent = `＋ ${this.messages.addWaypoint}`;
    this.query<HTMLElement>('.sb-editor__hint').textContent = this.messages.routeHint;
    this.query<HTMLTextAreaElement>('.sb-editor__notes').placeholder = this.messages.notesPlaceholder;
    this.query<HTMLTextAreaElement>('.sb-editor__notes').ariaLabel = this.messages.notes;
    this.query<HTMLElement>('.sb-editor__notes-drawer h2').textContent = this.messages.notes;
    this.query<HTMLElement>('.sb-editor__notes-drawer footer span').textContent = this.messages.notesAutosave;
    const notesButton = this.query<HTMLButtonElement>('[data-action="notes"]');
    notesButton.querySelector('span')!.textContent = this.messages.notes;
    notesButton.title = notesButton.ariaLabel = this.messages.notes;
    notesButton.setAttribute('aria-expanded', 'false');
    const closeNotes = this.query<HTMLButtonElement>('.sb-editor__notes-drawer [data-action="close-notes"]');
    closeNotes.title = closeNotes.ariaLabel = this.messages.close;
    this.query<HTMLSpanElement>('.sb-editor__save span').textContent = this.messages.save;
    this.query<HTMLButtonElement>('[data-action="save"]').ariaLabel = this.messages.save;
    const helpButton = this.query<HTMLButtonElement>('[data-action="help"]');
    helpButton.title = helpButton.ariaLabel = this.messages.help;
    const closeHelp = this.query<HTMLButtonElement>('[data-action="close-help"]');
    closeHelp.title = closeHelp.ariaLabel = this.messages.close;
    for (const [panel, label] of [
      ['tools', this.messages.toolboxLabel],
      ['board', this.messages.boardPanel],
      ['inspector', this.messages.inspectorLabel]
    ] as const) {
      const button = this.query<HTMLButtonElement>(`.sb-editor__mobile-nav [data-panel="${panel}"]`);
      button.querySelector('span')!.textContent = label;
      button.ariaLabel = label;
      if (panel === 'board') button.setAttribute('aria-current', 'true');
    }
    for (const [name, value] of [
      ['eyebrow', this.messages.help],
      ['title', this.messages.helpTitle],
      ['intro', this.messages.helpIntro],
      ['basics-title', this.messages.helpBasicsTitle],
      ['select', this.messages.helpBasicsSelect],
      ['add', this.messages.helpBasicsAdd],
      ['move', this.messages.helpBasicsMove],
      ['zoom', this.messages.helpBasicsZoom],
      ['shortcuts-title', this.messages.helpShortcutsTitle],
      ['gestures-title', this.messages.helpGesturesTitle],
      ['gesture-select', this.messages.gestureSelect],
      ['gesture-zoom', this.messages.gestureZoom],
      ['gesture-curve', this.messages.gestureCurve],
      ['gesture-inspector', this.messages.gestureInspector],
      ['nudge', this.messages.shortcutNudge],
      ['save', this.messages.shortcutSave],
      ['animate-title', this.messages.helpAnimateTitle],
      ['animate-beats', this.messages.helpAnimateBeats],
      ['animate-order', this.messages.helpAnimateOrder],
      ['animate-ball', this.messages.helpAnimateBall],
      ['animate-steps', this.messages.helpAnimateSteps],
      ['animate-play', this.messages.helpAnimatePlay],
      ['copy', this.messages.shortcutCopy],
      ['paste', this.messages.shortcutPaste],
      ['cut', this.messages.shortcutCut],
      ['delete', this.messages.shortcutDelete],
      ['undo', this.messages.shortcutUndo],
      ['redo', this.messages.shortcutRedo],
      ['rotate', this.messages.shortcutRotate],
      ['deselect', this.messages.shortcutDeselect],
      ['shortcut-help', this.messages.shortcutHelp]
    ] as const) this.query<HTMLElement>(`[data-help="${name}"]`).textContent = value;
    for (const [action, message] of [
      ['undo', this.messages.undo],
      ['redo', this.messages.redo],
      ['delete', this.messages.deleteSelection],
      ['clear', this.messages.clearBoard]
    ] as const) {
      const button = this.query<HTMLButtonElement>(`[data-action="${action}"]`);
      button.title = button.ariaLabel = message;
    }
  }

  private surfaceRatio(): number {
    try { return this.board.registry.getSurface(this.board.getDocument().surface.type).ratio; }
    catch { return 1; }
  }

  /**
   * Writes a beat on every movement that has none: the new arrow gets the beat
   * that fits the sequence, older diagrams get the proposed order once. Arrows
   * that already have a beat keep it.
   */
  private adoptBeats(onlyId?: string): void {
    const document = this.board.getDocument();
    const actions = actionsOf(document);
    const missing = actions.filter(action => action.beat === undefined && (!onlyId || action.id === onlyId));
    if (!missing.length) return;
    const fixed = new Map(actions.filter(action => action.beat !== undefined).map(action => [action.id, action.beat!]));
    const proposed = inferBeats(document, { ratio: this.surfaceRatio(), fixed });
    const beats = compactBeats(new Map(actions.filter(action => action.beat !== undefined || missing.includes(action)).map(action => [action.id, proposed.get(action.id) ?? 1])));
    this.writeBeats(beats, false);
  }

  /** Stores beats; returns true when something changed. */
  private writeBeats(beats: ReadonlyMap<string, number>, recordHistory: boolean, still?: StillChange): boolean {
    const patches = this.board.getDocument().elements.flatMap(element => {
      let data: Record<string, unknown> = { ...(element.data ?? {}) };
      let changed = false;
      if (still?.id === element.id) {
        // A still arrow keeps no beat: it is drawn, never played.
        if (still.still) { delete data.beat; data.animate = false; }
        else delete data.animate;
        changed = true;
      }
      const beat = beats.get(element.id);
      if (beat !== undefined && data.beat !== beat) { data = { ...data, beat }; changed = true; }
      return changed ? [{ id: element.id, patch: { data } }] : [];
    });
    this.board.updateMany(patches, { recordHistory });
    return patches.length > 0;
  }

  private setBeats(beats: Map<string, number>, message: string, still?: StillChange): void {
    try {
      if (this.writeBeats(beats, true, still)) this.setStatus(message, 'success');
      this.updateSelection();
    } catch (error) { this.setStatus((error as Error).message, 'error'); }
  }

  private autoOrder(): void {
    this.setBeats(inferBeats(this.board.getDocument(), { ratio: this.surfaceRatio() }), this.messages.autoOrdered);
  }

  /** The badge on an arrow moves it to the next beat, back to 1 after a new last beat. */
  private cycleBeat(elementId: string): void {
    const beats = resolveBeats(this.board.getDocument(), { ratio: this.surfaceRatio() });
    const current = beats.get(elementId);
    if (current === undefined) return;
    const count = Math.max(...beats.values());
    const alone = [...beats.values()].filter(beat => beat === current).length === 1;
    const next = current >= count ? (alone ? 1 : count + 1) : current + 1;
    beats.set(elementId, next > count + 1 ? 1 : next);
    this.setBeats(compactBeats(beats), this.messages.beatUpdated);
  }

  private updateBeatField(element: BoardElement): void {
    const field = this.query<HTMLElement>('[data-field="beat"]');
    const beats = resolveBeats(this.board.getDocument(), { ratio: this.surfaceRatio() });
    const still = isStill(element) && movementOf(element) !== undefined;
    const beat = beats.get(element.id);
    field.hidden = beat === undefined && !still;
    if (beat === undefined && !still) return;
    const count = beats.size ? Math.max(...beats.values()) : 0;
    const select = field.querySelector('select')!;
    const options = Array.from({ length: count + 1 }, (_, index) => {
      const value = index + 1;
      const label = value > count ? `${this.messages.beatOption.replace('{beat}', String(value))} (${this.messages.newBeat.toLowerCase()})` : this.messages.beatOption.replace('{beat}', String(value));
      return `<option value="${value}">${label}</option>`;
    });
    select.innerHTML = [`<option value="0">${this.messages.notAnimated}</option>`, ...options].join('');
    select.value = still ? '0' : String(beat);
  }

  /** Plays the step (or one beat) on the board itself. Any click or edit stops it. */
  private preview(beat?: number): void {
    this.stopPreview();
    this.flushNotes();
    const document = this.board.getDocument();
    const fromPrevious = Boolean(this.steps && this.activeStep > 0 && beat === undefined);
    if (!actionsOf(document).length && !fromPrevious) return;
    const documents = this.steps ? this.getSequence().steps.map(step => step.document) : [document];
    const player = this.startPlayer(documents, 500);
    void player.playStep(this.getActiveStep(), beat, { fromPrevious }).then(() => { if (this.player === player) this.stopPreview(); });
  }

  /** Plays every step from the first one, as the animation will be shown. */
  private playAll(): void {
    if (!this.steps) return;
    this.stopPreview();
    const player = this.startPlayer(this.getSequence().steps.map(step => step.document), 650);
    player.addEventListener('statechange', event => this.markPlayingStep((event as CustomEvent<StepPlayerState>).detail.step));
    void player.play().then(() => { if (this.player === player) this.stopPreview(); });
  }

  /** Plays only the current step, next to the zoom controls: the inspector's « Preview » hides the board on small screens. */
  private mountStepPlayButton(): void {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'sb-editor__step-play';
    button.dataset.action = 'play-step';
    button.hidden = true;
    button.innerHTML = ICONS.play;
    button.addEventListener('click', () => this.preview());
    this.boardHost.querySelector('.sb-canvas__viewport-controls')?.prepend(button);
  }

  private startPlayer(documents: BoardDocument[], hold: number): StepPlayer {
    this.board.clearSelection();
    // On phones and tablets the inspector replaces the board: a preview started from it is shown on the board.
    if (this.root.dataset.mobilePanel !== 'board') this.showMobilePanel('board');
    const player = new StepPlayer(this.board, documents, { hold });
    this.player = player;
    this.root.dataset.previewing = 'true';
    this.query<HTMLButtonElement>('[data-action="stop-preview"]').hidden = false;
    this.query<HTMLButtonElement>('[data-action="preview"]').setAttribute('aria-pressed', 'true');
    return player;
  }

  private markPlayingStep(step: number | null): void {
    this.root.querySelectorAll<HTMLElement>('.sb-editor__step[data-step]').forEach(button => {
      const playing = Number(button.dataset.step) === step;
      button.classList.toggle('is-playing', playing);
      if (playing) button.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    });
  }

  private stopPreview(): void {
    const player = this.player;
    if (!player) return;
    this.player = undefined;
    player.destroy();
    this.markPlayingStep(null);
    delete this.root.dataset.previewing;
    this.root.querySelector<HTMLButtonElement>('[data-action="stop-preview"]')?.setAttribute('hidden', '');
    this.root.querySelector<HTMLButtonElement>('[data-action="preview"]')?.setAttribute('aria-pressed', 'false');
  }

  private emitChange(document: BoardDocument = this.board.getDocument()): void {
    const detail: EditorChangeDetail = { document };
    if (this.steps) {
      this.steps[this.activeStep].document = document;
      detail.sequence = clone({ schema: 'sportsboard-sequence', version: 1, steps: this.steps });
      detail.step = this.activeStep;
    }
    this.setDirty(true);
    this.dispatchEvent(new CustomEvent<EditorChangeDetail>('change', { detail }));
  }

  /** Validates a sequence, keeps its steps and returns the document of the step to show. */
  private adoptSequence(sequence: SequenceDocument, step = 0): BoardDocument {
    const registry = this.sport.createRegistry();
    if (!sequence.steps?.length) {
      sequence = { ...sequence, steps: [{ id: sequenceStepId(), document: { schema: 'sportsboard', version: 1, surface: { type: this.options.surface ?? this.sport.surfaces[0].id }, elements: [] } }] };
    }
    validateSequenceDocument(sequence, registry);
    for (const item of sequence.steps) {
      if (!this.supportsSurface(item.document.surface.type)) throw new Error(`Sport '${this.sport.id}' does not support surface '${item.document.surface.type}'`);
    }
    this.steps = clone(sequence.steps);
    this.activeStep = Math.max(0, Math.min(Number.isFinite(step) ? Math.trunc(step) : 0, this.steps.length - 1));
    this.stepHistory.clear();
    this.ending = undefined;
    for (const id of this.thumbnails.keys()) if (!this.steps.some(item => item.id === id)) this.thumbnails.delete(id);
    return clone(this.steps[this.activeStep].document);
  }

  /** Keeps the active step's board and undo history before another step is shown. */
  private storeActiveStep(): void {
    if (!this.steps) return;
    this.flushNotes();
    const step = this.steps[this.activeStep];
    step.document = this.board.getDocument();
    this.stepHistory.set(step.id, this.board.getHistory());
  }

  private showStep(index: number, store = true): void {
    if (!this.steps) return;
    this.stopPreview();
    if (store) this.storeActiveStep();
    this.activeStep = Math.max(0, Math.min(index, this.steps.length - 1));
    const step = this.steps[this.activeStep];
    this.quiet = true;
    try {
      this.board.load(step.document);
      const history = this.stepHistory.get(step.id);
      if (history) this.board.setHistory(history);
      this.adoptBeats();
    } finally { this.quiet = false; }
    this.selectedId = null;
    this.notesHistoryOpen = false;
    this.propertyHistoryOpen = false;
    const surface = this.board.getDocument().surface.type;
    this.applySurfaceRatio(surface);
    this.renderSurfaceButtons(surface);
    this.populateNotes();
    this.updateSelection();
    this.sequence?.render();
    this.updateGhost();
    this.renderSteps();
    this.dispatchEvent(new CustomEvent<EditorStepChangeDetail>('stepchange', { detail: { step: this.activeStep, count: this.steps.length } }));
  }

  /** Where the players stand once a step's movements are played: the start of the next one. */
  private endingOf(document: BoardDocument): BoardDocument {
    // Step documents are replaced, never edited in place: the same object has the same ending.
    if (this.ending?.source === document) return this.ending.document;
    let ending: BoardDocument;
    try {
      const ratio = this.board.registry.getSurface(document.surface.type).ratio;
      ending = withoutMovements(buildTimeline(document, { ratio }).endState());
      validateBoardDocument(ending, this.board.registry);
    } catch { ending = withoutMovements(document); }
    this.ending = { source: document, document: ending };
    return ending;
  }

  /** Shows faintly where the previous step left each player who now starts elsewhere. */
  private updateGhost(): void {
    if (!this.board) return;
    if (!this.steps || this.activeStep === 0) { this.board.setGhost(null); return; }
    const ending = this.endingOf(this.steps[this.activeStep - 1].document);
    const current = this.board.getDocument();
    const matches = matchElements(ending, current);
    const ghost = ending.elements.filter(element => {
      if (typeof element.x !== 'number' || typeof element.y !== 'number' || element.attachment) return false;
      const match = matches.get(element.id);
      return !match || Math.hypot((match.x ?? 0) - element.x, (match.y ?? 0) - element.y) > .01;
    });
    this.board.setGhost(ghost.length ? ghost : null);
  }

  private handleStepClick(event: Event): void {
    const target = event.target as Element;
    const card = target.closest<HTMLElement>('[data-step]');
    if (card) {
      const index = Number(card.dataset.step);
      if (index === this.activeStep && target.closest('.sb-editor__step-name')) return this.startRename();
      return this.setActiveStep(index);
    }
    const action = target.closest<HTMLElement>('[data-step-action]')?.dataset.stepAction;
    switch (action) {
      case 'add': return this.addStep(this.steps ? this.steps.length - 1 : 0);
      case 'insert': return this.addStep();
      case 'previous': return this.setActiveStep(this.activeStep - 1);
      case 'next': return this.setActiveStep(this.activeStep + 1);
      case 'toggle-list': return this.toggleStepList();
      case 'delete': return this.deleteStep();
      case 'earlier': return this.moveStep(-1);
      case 'later': return this.moveStep(1);
    }
  }

  /** Small screens show one line under the board; this unfolds every step and its tools. */
  private toggleStepList(open = !this.root.hasAttribute('data-steps-open')): void {
    this.root.toggleAttribute('data-steps-open', open);
    const button = this.query<HTMLButtonElement>('[data-step-action="toggle-list"]');
    button.setAttribute('aria-expanded', String(open));
    button.title = button.ariaLabel = open ? this.messages.hideSteps : this.messages.showSteps;
    if (open) this.root.querySelector('.sb-editor__step.is-active')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }

  /** A new step right after the given one (the active one by default), starting where that one ends. */
  addStep(after: number = this.activeStep): void {
    if (!this.steps) return;
    if (this.steps.length >= MAX_SEQUENCE_STEPS) return this.setStatus(this.messages.stepLimit, 'error');
    this.storeActiveStep();
    const index = Math.max(0, Math.min(this.steps.length - 1, Math.trunc(after)));
    const document = this.endingOf(this.steps[index].document);
    this.steps.splice(index + 1, 0, { id: sequenceStepId(), document: clone(document) });
    this.showStep(index + 1, false);
    this.emitChange();
    this.setStatus(this.messages.stepAdded, 'success');
  }

  private deleteStep(): void {
    if (!this.steps || this.steps.length < 2) return;
    const step = this.steps[this.activeStep];
    const drawn = this.board.getDocument().elements.length > 0;
    if (drawn && typeof window.confirm === 'function' && !window.confirm(this.messages.deleteStepConfirm)) return;
    this.steps.splice(this.activeStep, 1);
    this.stepHistory.delete(step.id);
    this.thumbnails.delete(step.id);
    this.showStep(Math.min(this.activeStep, this.steps.length - 1), false);
    this.emitChange();
    this.setStatus(this.messages.stepDeleted, 'success');
  }

  private moveStep(offset: number): void {
    if (!this.steps) return;
    const target = this.activeStep + offset;
    if (target < 0 || target >= this.steps.length) return;
    this.storeActiveStep();
    [this.steps[this.activeStep], this.steps[target]] = [this.steps[target], this.steps[this.activeStep]];
    this.activeStep = target;
    this.updateGhost();
    this.renderSteps();
    this.emitChange();
    this.setStatus(this.messages.stepMoved, 'success');
  }

  /** Turns the active step's name into a text field on its thumbnail (phones have the title field above the board). */
  private startRename(): void {
    if (!this.steps) return;
    const heading = this.query<HTMLInputElement>('[data-step-field="heading"]');
    if (getComputedStyle(heading).display !== 'none') { heading.focus(); heading.select(); return; }
    const caption = this.query<HTMLInputElement>('[data-step-field="caption"]');
    this.root.querySelector<HTMLElement>('.sb-editor__step.is-active')?.parentElement?.append(caption);
    this.renameFrom = caption.value = this.steps[this.activeStep].caption ?? '';
    caption.hidden = false;
    caption.focus();
    caption.select();
  }

  private finishRename(toBoard = true): void {
    const caption = this.root.querySelector<HTMLInputElement>('[data-step-field="caption"]');
    if (!caption || caption.hidden) return;
    caption.hidden = true;
    this.query<HTMLElement>('.sb-editor__step-bar').append(caption);
    if (toBoard) this.focusBoard();
  }

  private updateStepCaption(value: string): void {
    if (!this.steps) return;
    const step = this.steps[this.activeStep];
    const caption = value.replace(/\s+/g, ' ').trimStart();
    if (caption.trim()) step.caption = caption; else delete step.caption;
    const label = this.root.querySelector<HTMLElement>(`.sb-editor__step[data-step="${this.activeStep}"] .sb-editor__step-name`);
    if (label) label.textContent = this.stepName(this.activeStep);
    const heading = this.query<HTMLInputElement>('[data-step-field="heading"]');
    if (document.activeElement !== heading) heading.value = step.caption ?? '';
    this.emitChange();
  }

  private stepName(index: number): string {
    return this.steps?.[index]?.caption?.trim() || this.message('stepLabel', { number: index + 1 });
  }

  /** With several steps, the main button plays them all; the sequence panel plays the one shown. */
  private playsAll(): boolean {
    return Boolean(this.steps && this.steps.length > 1);
  }

  private labelPreviewButton(): void {
    const button = this.root.querySelector<HTMLButtonElement>('[data-action="preview"]');
    if (!button) return;
    const all = this.playsAll();
    button.querySelector('span')!.textContent = all ? this.messages.playAll : this.messages.preview;
    button.title = button.ariaLabel = all ? this.messages.playAllHint : this.messages.previewStep;
    // « Play all » leaves no way to play only this step without the inspector, which hides the board on small screens.
    const stepButton = this.root.querySelector<HTMLButtonElement>('[data-action="play-step"]');
    if (!stepButton) return;
    stepButton.hidden = !all;
    stepButton.title = stepButton.ariaLabel = this.messages.previewStep;
  }

  /** The step list beside the board (under it on small screens): one thumbnail per step, then « New step ». */
  private renderSteps(): void {
    this.labelPreviewButton();
    const stepsHelp = this.root.querySelector<HTMLElement>('[data-help="animate-steps"]');
    if (stepsHelp) stepsHelp.hidden = !this.steps;
    const container = this.root.querySelector<HTMLElement>('.sb-editor__steps');
    if (!container) return;
    container.hidden = !this.steps;
    this.query<HTMLInputElement>('[data-step-field="heading"]').hidden = !this.steps;
    this.root.toggleAttribute('data-sequence', Boolean(this.steps));
    if (!this.steps) return;
    const steps = this.steps;
    const escapeHtml = (value: string): string => value.replace(/[&<>"']/g, character => `&#${character.charCodeAt(0)};`);
    this.finishRename(false);
    const list = this.query<HTMLOListElement>('.sb-editor__step-list');
    list.innerHTML = steps.map((step, index) => {
      const active = index === this.activeStep;
      const thumbnail = this.thumbnails.get(step.id)?.url;
      return `<li><button type="button" class="sb-editor__step${active ? ' is-active' : ''}" data-step="${index}" data-step-id="${escapeHtml(step.id)}" ${active ? 'aria-current="step"' : ''} title="${escapeHtml(this.stepName(index))}">
        <span class="sb-editor__step-image">${thumbnail ? `<img src="${thumbnail}" alt="">` : ''}</span>
        <span class="sb-editor__step-number">${index + 1}</span>
        <span class="sb-editor__step-name"${active ? ` title="${escapeHtml(this.messages.renameStep)}"` : ''}>${escapeHtml(this.stepName(index))}</span>
      </button></li>`;
    }).join('') + `<li><button type="button" class="sb-editor__step-add" data-step-action="add" title="${escapeHtml(this.messages.addStepHint)}" ${steps.length >= MAX_SEQUENCE_STEPS ? 'disabled' : ''}>${ICONS.plus}<span>${escapeHtml(this.messages.addStep)}</span></button></li>`;
    list.querySelector('.is-active')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    this.query<HTMLElement>('.sb-editor__step-position').textContent = this.message('stepPosition', { number: this.activeStep + 1, count: steps.length });
    const heading = this.query<HTMLInputElement>('[data-step-field="heading"]');
    if (document.activeElement !== heading) heading.value = steps[this.activeStep].caption ?? '';
    for (const [action, disabled] of [['earlier', this.activeStep === 0], ['later', this.activeStep === steps.length - 1], ['delete', steps.length < 2], ['previous', this.activeStep === 0], ['next', this.activeStep === steps.length - 1]] as const) {
      this.query<HTMLButtonElement>(`[data-step-action="${action}"]`).disabled = disabled;
    }
    this.scheduleThumbnails(0);
  }

  private scheduleThumbnails(delay = 450): void {
    if (this.thumbnailTimer) clearTimeout(this.thumbnailTimer);
    this.thumbnailTimer = setTimeout(() => { void this.refreshThumbnails(); }, delay);
  }

  /** Draws the thumbnails that are missing or out of date, one at a time. */
  private async refreshThumbnails(): Promise<void> {
    if (!this.steps) return;
    const run = ++this.thumbnailRun;
    for (const step of [...this.steps]) {
      const source = step.document;
      if (this.thumbnails.get(step.id)?.source === source) continue;
      let url: string;
      try { url = await renderSportsBoardThumbnailDataURL({ data: source, sport: this.sport, width: 360, type: 'image/png' }); }
      catch { continue; }
      if (run !== this.thumbnailRun) return;
      this.thumbnails.set(step.id, { source, url });
      const holder = this.root.querySelector<HTMLElement>(`.sb-editor__step[data-step-id="${CSS.escape(step.id)}"] .sb-editor__step-image`);
      if (holder) holder.innerHTML = `<img src="${url}" alt="">`;
    }
  }

  private message(key: keyof EditorMessages, values: Record<string, string | number>): string {
    return values
      ? Object.entries(values).reduce((message, [name, value]) => message.replaceAll(`{${name}}`, String(value)), this.messages[key])
      : this.messages[key];
  }

  private query<T extends Element>(selector: string): T {
    const value = this.root.querySelector<T>(selector);
    if (!value) throw new Error(`SportsBoardEditor internal element not found: ${selector}`);
    return value;
  }
}
