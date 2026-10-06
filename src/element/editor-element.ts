import { isSequenceDocument, type BoardDocument, type BoardImageOptions, type SequenceDocument } from '../core/index.js';
import type { SportsBoardThumbnailOptions } from '../viewer/index.js';
import { SportsBoardEditor, type EditorChangeDetail, type EditorDirtyDetail, type EditorStepChangeDetail } from '../editor/index.js';
import { createBasketballEditor } from '../sports/basketball/editor.js';
import type { BasketballMessages } from '../sports/basketball/i18n.js';
import { createFootballEditor } from '../sports/football/editor.js';
import type { FootballMessages } from '../sports/football/i18n.js';
import { createVolleyballEditor } from '../sports/volleyball/editor.js';
import type { VolleyballMessages } from '../sports/volleyball/i18n.js';
import { mountElementStyles } from './styles.js';
import {
  booleanAttribute,
  clone,
  copyOptions,
  emit,
  HTMLElementBase,
  parseJSON,
  resolveElementData,
  resolveIdentity,
  upgradeProperty
} from './shared.js';
import type {
  SportsBoardEditorElementOptions,
  SportsBoardElementChangeDetail,
  SportsBoardElementErrorDetail,
  SportsBoardElementReadyDetail,
  SportsBoardElementSaveDetail,
  SportsBoardElementStepChangeDetail
} from './types.js';

const observedAttributes = ['sport', 'locale', 'surface', 'show-save', 'warn-unsaved', 'data', 'options', 'step'];
type EditorData = BoardDocument | SequenceDocument | string;

/** Complete editing interface for one built-in sport. */
export class SportsBoardEditorElement extends HTMLElementBase {
  static readonly formAssociated = true;
  static get observedAttributes(): string[] { return observedAttributes; }

  instance?: SportsBoardEditor;
  private elementOptions: SportsBoardEditorElementOptions = {};
  private documentData?: EditorData;
  private internals?: ElementInternals;
  private mountQueued = false;
  /** Set when new content replaces the edited one: a remount then starts a fresh undo history. */
  private contentReplaced = false;

  constructor() {
    super();
    this.internals = this.attachInternals?.();
  }

  connectedCallback(): void {
    mountElementStyles();
    upgradeProperty(this, 'options');
    upgradeProperty(this, 'data');
    upgradeProperty(this, 'value');
    // Moved elsewhere in the page: the editor came along, with its undo history.
    if (!this.instance) this.scheduleMount();
  }

  disconnectedCallback(): void {
    this.mountQueued = false;
    // A move is a disconnect then a connect in the same task: only a real removal destroys the editor.
    queueMicrotask(() => { if (!this.isConnected) this.destroy(); });
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void {
    if (oldValue === newValue || !this.isConnected) return;
    if (name === 'step' && this.instance) {
      if (this.instance.isSequence() && newValue !== null) this.instance.setActiveStep(Number(newValue));
      return;
    }
    if (name === 'data') {
      try {
        this.documentData = newValue ? parseJSON<BoardDocument | SequenceDocument>(newValue, 'data attribute') : undefined;
        if (this.documentData !== undefined && this.instance) this.load(this.documentData);
        else { this.contentReplaced = true; this.scheduleMount(); }
      } catch (value) { this.emitError(value); }
      return;
    }
    this.scheduleMount();
  }

  get options(): SportsBoardEditorElementOptions {
    return {
      ...copyOptions(this.elementOptions),
      messages: this.elementOptions.messages ? { ...this.elementOptions.messages } : undefined,
      colorPalette: this.elementOptions.colorPalette?.map(color => ({ ...color }))
    };
  }

  set options(value: SportsBoardEditorElementOptions) {
    this.elementOptions = {
      ...copyOptions(value ?? {}),
      messages: value.messages ? { ...value.messages } : undefined,
      colorPalette: value.colorPalette?.map(color => ({ ...color }))
    };
    if (Object.hasOwn(this.elementOptions, 'data')) { this.documentData = this.elementOptions.data; this.contentReplaced = true; }
    this.scheduleMount();
  }

  /** The board, or the whole sequence when the editor holds one. */
  get data(): EditorData | undefined {
    if (this.instance) return this.instance.isSequence() ? this.instance.getSequence() : this.instance.getDocument();
    return this.documentData === undefined ? undefined : clone(this.documentData);
  }

  set data(value: EditorData | undefined) {
    this.documentData = value === undefined ? undefined : clone(value);
    if (value !== undefined && this.instance) this.load(value);
    else { this.contentReplaced = true; this.scheduleMount(); }
  }

  get value(): string { return this.toJSON() ?? ''; }
  /** True when the editor holds changes made since it was loaded or last saved. */
  isDirty(): boolean { return this.instance?.isDirty() ?? false; }
  /** Marks the content as saved (false) once the application stored it, or as unsaved (true) when storing failed. */
  setDirty(dirty: boolean): void { this.instance?.setDirty(dirty); }
  set value(value: string) { this.load(value); }

  getDocument(): BoardDocument | undefined { return this.instance?.getDocument(); }
  /** Every step; a single board comes back as a one-step sequence. */
  getSequence(): SequenceDocument | undefined { return this.instance?.getSequence(); }
  /** Edits a sequence, starting on one of its steps. */
  loadSequence(sequence: SequenceDocument | string, step = 0): void {
    this.setAttribute('step', String(step));
    this.load(sequence);
  }
  getActiveStep(): number { return this.instance?.getActiveStep() ?? Number(this.getAttribute('step') ?? 0); }
  setActiveStep(index: number): void { this.instance?.setActiveStep(index); }
  /** Adds a step after the active one, starting where it ends. */
  addStep(after?: number): void { this.instance?.addStep(after); }
  /** An image of one step of the sequence (webp, 640 px wide by default). */
  renderStepImage(index?: number, options?: Omit<SportsBoardThumbnailOptions, 'data' | 'sport'>): Promise<Blob> {
    if (!this.instance) return Promise.reject(new Error('SportsBoard editor is not mounted'));
    return this.instance.renderStepImage(index, options);
  }
  toJSON(pretty = false): string | undefined { return this.instance?.toJSON(pretty); }
  toCanvas(options?: BoardImageOptions): HTMLCanvasElement | undefined { return this.instance?.toCanvas(options); }
  toDataURL(options?: BoardImageOptions): string | undefined { return this.instance?.toDataURL(options); }
  toBlob(options?: BoardImageOptions): Promise<Blob> {
    if (!this.instance) return Promise.reject(new Error('SportsBoard editor is not mounted'));
    return this.instance.toBlob(options);
  }

  load(data: EditorData): void {
    this.documentData = clone(data);
    if (!this.instance) return this.scheduleMount();
    const parsed = typeof data === 'string' ? parseJSON<BoardDocument | SequenceDocument>(data, 'document') : data;
    if (isSequenceDocument(parsed)) this.instance.loadSequence(parsed, this.requestedStep());
    else this.instance.load(parsed);
    this.documentData = this.data;
    this.syncFormValue();
  }

  mount(): SportsBoardEditor {
    const options = this.resolveOptions();
    const identity = resolveIdentity(this, options);
    const data = resolveElementData<BoardDocument | SequenceDocument>(this, this.documentData, options.data);
    const sport = identity.sport === 'football'
      ? createFootballEditor(identity.locale, options.sportMessages as Partial<FootballMessages>)
      : identity.sport === 'volleyball'
        ? createVolleyballEditor(identity.locale, options.sportMessages as Partial<VolleyballMessages>)
        : createBasketballEditor(identity.locale, options.sportMessages as Partial<BasketballMessages>);

    // A remount (new locale, court, save button…) keeps the step shown and its undo history.
    const previous = this.instance && !this.contentReplaced
      ? { step: this.instance.getActiveStep(), history: this.instance.getBoard().getHistory(), dirty: this.instance.isDirty() }
      : undefined;
    this.instance?.destroy();
    this.instance = new SportsBoardEditor(this, {
      data,
      sport,
      surface: identity.surface,
      locale: identity.locale,
      messages: options.messages,
      showSave: options.showSave,
      saveLabel: options.saveLabel,
      colorPalette: options.colorPalette,
      onSave: options.onSave,
      warnOnUnsavedChanges: booleanAttribute(this, 'warn-unsaved') ?? options.warnOnUnsavedChanges,
      step: previous?.step ?? this.requestedStep(options.step)
    });
    this.contentReplaced = false;
    if (previous) {
      this.instance.setHistory(previous.history);
      this.instance.setDirty(previous.dirty);
    }
    this.documentData = this.data;
    this.bindInstance(this.instance);
    this.syncFormValue();
    emit<SportsBoardElementReadyDetail>(this, 'ready', {
      document: this.instance.getDocument(), mode: 'editor', sport: identity.sport
    });
    return this.instance;
  }

  destroy(): void {
    this.instance?.destroy();
    this.instance = undefined;
    this.internals?.setFormValue(null);
  }

  private bindInstance(instance: SportsBoardEditor): void {
    instance.addEventListener('viewportchange', event => emit(this, 'viewportchange', (event as CustomEvent).detail));
    instance.addEventListener('change', event => {
      const { document, sequence, step } = (event as CustomEvent<EditorChangeDetail>).detail;
      this.documentData = sequence ?? document;
      // One serialization per change, shared by the form value and the event.
      const json = JSON.stringify(sequence ?? document);
      this.internals?.setFormValue(json);
      emit<SportsBoardElementChangeDetail>(this, 'change', { document, sequence, step, json });
    });
    instance.addEventListener('dirtychange', event => emit<EditorDirtyDetail>(this, 'dirtychange', (event as CustomEvent<EditorDirtyDetail>).detail));
    instance.addEventListener('stepchange', event => {
      const detail = (event as CustomEvent<EditorStepChangeDetail>).detail;
      this.documentData = this.data;
      emit<SportsBoardElementStepChangeDetail>(this, 'stepchange', detail);
    });
    instance.addEventListener('save', event => {
      const detail = (event as CustomEvent<SportsBoardElementSaveDetail>).detail;
      this.documentData = detail.document;
      this.syncFormValue();
      emit<SportsBoardElementSaveDetail>(this, 'save', detail);
    });
    instance.addEventListener('status', event => emit(this, 'status', (event as CustomEvent).detail));
  }

  private resolveOptions(): SportsBoardEditorElementOptions {
    const serialized = this.getAttribute('options');
    const attributeOptions = serialized ? parseJSON<SportsBoardEditorElementOptions>(serialized, 'options attribute') : {};
    return {
      ...attributeOptions,
      ...this.elementOptions,
      showSave: booleanAttribute(this, 'show-save') ?? this.elementOptions.showSave ?? attributeOptions.showSave
    };
  }

  private scheduleMount(): void {
    if (!this.isConnected || this.mountQueued) return;
    this.mountQueued = true;
    queueMicrotask(() => {
      this.mountQueued = false;
      if (!this.isConnected) return;
      try { this.mount(); }
      catch (value) { this.emitError(value); }
    });
  }

  private requestedStep(fallback?: number): number {
    const attribute = this.getAttribute('step');
    const step = attribute !== null ? Number(attribute) : fallback ?? this.elementOptions.step ?? 0;
    return Number.isFinite(step) ? step : 0;
  }

  private syncFormValue(): void { this.internals?.setFormValue(this.toJSON() ?? ''); }

  private emitError(value: unknown): void {
    const error = value instanceof Error ? value : new Error(String(value));
    emit<SportsBoardElementErrorDetail>(this, 'error', { error });
  }
}

export function defineSportsBoardEditorElement(tagName = 'sports-board-editor'): void {
  if (!globalThis.customElements) throw new Error('Custom elements are not available in this environment');
  if (!customElements.get(tagName)) customElements.define(tagName, SportsBoardEditorElement);
}
