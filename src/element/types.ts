import type { BoardDocument, BoardImageOptions, SequenceDocument } from '../core/index.js';
import type { EditorColorOption, EditorMessages } from '../editor/types.js';
import type { BasketballMessages } from '../sports/basketball/i18n.js';
import type { FootballMessages } from '../sports/football/i18n.js';
import type { VolleyballMessages } from '../sports/volleyball/i18n.js';
import type { SportsBoardLocale, ViewerMessages } from '../viewer/types.js';

export type BuiltInSport = 'basketball' | 'football' | 'volleyball';
export type SportsBoardSportMessages = Partial<BasketballMessages> | Partial<FootballMessages> | Partial<VolleyballMessages>;

export interface SportsBoardElementOptions {
  sport?: BuiltInSport;
  locale?: SportsBoardLocale;
  data?: BoardDocument | string;
  surface?: string;
  sportMessages?: SportsBoardSportMessages;
}

export interface SportsBoardViewerElementOptions extends SportsBoardElementOptions {
  controls?: boolean;
  interactive?: boolean;
  messages?: Partial<ViewerMessages>;
}

export interface SportsBoardEditorElementOptions extends Omit<SportsBoardElementOptions, 'data'> {
  /** One board, or a sequence holding every step of an exercise or a play. */
  data?: BoardDocument | SequenceDocument | string;
  /** For a sequence, the step shown first (0-based). The `step` attribute does the same. */
  step?: number;
  showSave?: boolean;
  saveLabel?: string;
  messages?: Partial<EditorMessages>;
  colorPalette?: EditorColorOption[];
  onSave?(document: BoardDocument): void;
  /** Asks before leaving the page with unsaved changes. The `warn-unsaved` attribute does the same. Defaults to true only when the Save button is shown. */
  warnOnUnsavedChanges?: boolean;
}

export interface SportsBoardElementReadyDetail {
  document: BoardDocument;
  mode: 'editor' | 'viewer';
  sport: BuiltInSport;
}

export interface SportsBoardElementChangeDetail {
  /** The board shown (the active step of a sequence). */
  document: BoardDocument;
  /** For a sequence, every step. */
  sequence?: SequenceDocument;
  /** For a sequence, the active step. */
  step?: number;
  /** The sequence when there is one, else the board. */
  json: string;
}

export interface SportsBoardElementStepChangeDetail {
  step: number;
  count: number;
}

export interface SportsBoardElementSaveDetail extends SportsBoardElementChangeDetail {}

export interface SportsBoardElementErrorDetail {
  error: Error;
}

export type SportsBoardElementImageOptions = BoardImageOptions;

declare global {
  interface HTMLElementTagNameMap {
    'sports-board-editor': import('./editor-element.js').SportsBoardEditorElement;
    'sports-board-viewer': import('./viewer-element.js').SportsBoardViewerElement;
  }
}
