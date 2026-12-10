import type { BoardDocument, ElementInput, Endpoint, Point, SequenceDocument, SportsBoard } from '../core/index.js';
import type { SportsBoardLocale, ViewerMessages, ViewerSportDefinition, ViewerSurface } from '../viewer/index.js';

export type { SportsBoardLocale } from '../viewer/index.js';

export interface EditorSurface extends ViewerSurface {
  label: string;
}

export interface EditorToolGroup {
  id: string;
  label: string;
  layout?: 'grid' | 'list';
}

export interface EditorElementTool {
  id: string;
  type?: string;
  group: string;
  label: string;
  icon: string;
  description?: string;
  create(point: Point, board: SportsBoard): ElementInput;
}

export interface EditorConnectorTool {
  id: string;
  group: string;
  label: string;
  icon: string;
  description?: string;
  /** Controls whether the connector's initial start requires an element, a free point, or either. */
  target: 'element' | 'point' | 'either';
  defaultLength?: number;
  defaultDirection?: Point;
  /** How the « Sequence » panel words this movement: "{actor} sets". Defaults to the animation it plays like. */
  action?: string;
  /** Same, when it ends on a player: "{actor} sets to {target}". */
  actionTo?: string;
  create(from: Endpoint, target: Endpoint): ElementInput;
}

export interface EditorSportDefinition extends ViewerSportDefinition {
  surfaces: EditorSurface[];
  groups: EditorToolGroup[];
  elements: EditorElementTool[];
  connectors: EditorConnectorTool[];
  /**
   * Where a tool lands when tapped instead of dropped, on the given surface: near this
   * point, beside what is already there. Defaults to the centre, which suits courts whose
   * centre is open but not a volleyball court, where it is the net.
   */
  placement?(tool: EditorElementTool | EditorConnectorTool, surface: string): Point | undefined;
  /** Short player names in the « Sequence » panel, such as "A{number}"; the editor's attacker and defender names otherwise. */
  shortNames?: { attacker?: string; defender?: string };
}

export interface EditorMessages extends ViewerMessages {
  surfaceLabel: string;
  undo: string;
  redo: string;
  deleteSelection: string;
  clearBoard: string;
  save: string;
  help: string;
  close: string;
  toolboxLabel: string;
  inspectorLabel: string;
  boardPanel: string;
  mobileNavigation: string;
  properties: string;
  number: string;
  color: string;
  textValue: string;
  movementLabel: string;
  movementLabelPlaceholder: string;
  movementType: string;
  movementRun: string;
  movementDribble: string;
  movementPass: string;
  route: string;
  addWaypoint: string;
  routeHint: string;
  notes: string;
  notesPlaceholder: string;
  notesAutosave: string;
  palette: string;
  documentColors: string;
  colorOption: string;
  annotations: string;
  genericEquipment: string;
  zone: string;
  freeText: string;
  textDefault: string;
  freeMarker: string;
  hurdle: string;
  pole: string;
  surfaceActivated: string;
  dropElement: string;
  elementAdded: string;
  connectorAddedFromSelection: string;
  connectorAddedAtCenter: string;
  waypointsAdded: string;
  numberUpdated: string;
  textUpdated: string;
  movementUpdated: string;
  beat: string;
  beatOption: string;
  sequence: string;
  sequenceHint: string;
  sequenceEmpty: string;
  newBeat: string;
  newBeatHint: string;
  autoOrder: string;
  autoOrdered: string;
  preview: string;
  previewStep: string;
  previewBeat: string;
  previewStop: string;
  moveBeatEarlier: string;
  moveBeatLater: string;
  moveActionEarlier: string;
  moveActionLater: string;
  beatUpdated: string;
  actionRun: string;
  actionDribble: string;
  actionPass: string;
  actionPassTo: string;
  actionShot: string;
  actionScreen: string;
  actionSomeone: string;
  coach: string;
  defenderShort: string;
  attackerShort: string;
  connectorNeedsSelection: string;
  waypointAddedHere: string;
  waypointRemoved: string;
  clearBoardConfirm: string;
  noSelection: string;
  duplicate: string;
  duplicated: string;
  unsavedChanges: string;
  shortcutNudge: string;
  shortcutSave: string;
  helpGesturesTitle: string;
  gestureSelect: string;
  gestureZoom: string;
  gestureCurve: string;
  gestureInspector: string;
  selectionRequired: string;
  elementDeleted: string;
  actionUndone: string;
  actionRedone: string;
  noActionAvailable: string;
  boardCleared: string;
  boardAlreadyEmpty: string;
  boardReadyToSave: string;
  colorUpdated: string;
  copied: string;
  pasted: string;
  cut: string;
  clipboardEmpty: string;
  helpTitle: string;
  helpIntro: string;
  helpBasicsTitle: string;
  helpBasicsSelect: string;
  helpBasicsAdd: string;
  helpBasicsMove: string;
  helpBasicsZoom: string;
  helpAnimateTitle: string;
  helpAnimateBeats: string;
  helpAnimateOrder: string;
  helpAnimateBall: string;
  helpAnimateSteps: string;
  helpAnimatePlay: string;
  helpShortcutsTitle: string;
  shortcutCopy: string;
  shortcutPaste: string;
  shortcutCut: string;
  shortcutDelete: string;
  shortcutUndo: string;
  shortcutRedo: string;
  shortcutRotate: string;
  shortcutDeselect: string;
  shortcutHelp: string;
  steps: string;
  stepLabel: string;
  stepPosition: string;
  stepCaption: string;
  stepCaptionPlaceholder: string;
  addStep: string;
  addStepHint: string;
  insertStep: string;
  previousStep: string;
  nextStep: string;
  showSteps: string;
  hideSteps: string;
  renameStep: string;
  deleteStep: string;
  deleteStepConfirm: string;
  moveStepEarlier: string;
  moveStepLater: string;
  playAll: string;
  playAllHint: string;
  stepAdded: string;
  stepDeleted: string;
  stepMoved: string;
  stepLimit: string;
}

export interface SportsBoardEditorOptions {
  /** One board, or a sequence: every step of an exercise or a play, edited together. */
  data?: BoardDocument | SequenceDocument | string;
  /** For a sequence, the step shown first (0-based). */
  step?: number;
  /** One editor instance owns exactly one sport definition. */
  sport: EditorSportDefinition;
  surface?: string;
  saveLabel?: string;
  showSave?: boolean;
  colorPalette?: EditorColorOption[];
  /** Selects one of the built-in JSON message catalogs. Defaults to English. */
  locale?: SportsBoardLocale;
  /** Overrides the English UI messages. Values may contain {label} or {count}. */
  messages?: Partial<EditorMessages>;
  onSave?(document: BoardDocument): void;
  /**
   * Asks before the page is left with changes made since the last save. Defaults to true
   * when the Save button is shown, false when the application saves on its own (showSave: false).
   */
  warnOnUnsavedChanges?: boolean;
}

export interface EditorDirtyDetail {
  /** True when the editor holds changes made since the last save. */
  dirty: boolean;
}

export interface EditorSaveDetail {
  /** The board shown (the active step of a sequence). */
  document: BoardDocument;
  /** For a sequence, every step. */
  sequence?: SequenceDocument;
  /** The sequence when there is one, else the board. */
  json: string;
}

export interface EditorChangeDetail {
  document: BoardDocument;
  sequence?: SequenceDocument;
  /** The active step of a sequence. */
  step?: number;
}

export interface EditorStepChangeDetail {
  step: number;
  count: number;
}

export interface EditorColorOption {
  value: string;
  label: string;
}
