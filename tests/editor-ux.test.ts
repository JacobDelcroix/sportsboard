import { describe, expect, it, vi } from 'vitest';
import { MODE_PRESETS, Registry, SportsBoard, type BoardDocument, type BoardPermissions } from '../src/core/index.js';
import { findFreeSpot } from '../src/editor/placement.js';
import { elementName } from '../src/editor/sequence.js';
import { resolveEditorMessages } from '../src/editor/i18n.js';
import { SportsBoardEditor } from '../src/editor/editor.js';

const document = (...points: Array<[number, number]>): BoardDocument => ({
  schema: 'sportsboard',
  version: 1,
  surface: { type: 'test.surface' },
  elements: points.map(([x, y], index) => ({ id: `e${index}`, type: 'test.player', x, y }))
});

describe('tapped tools find a free spot', () => {
  it('keeps the preferred point on an empty board', () => {
    expect(findFreeSpot(document(), { x: .5, y: .5 })).toEqual({ x: .5, y: .5 });
  });

  it('never lands on top of an element already there', () => {
    const board = document([.5, .5]);
    const spot = findFreeSpot(board, { x: .5, y: .5 });
    expect(Math.hypot(spot.x - .5, spot.y - .5)).toBeGreaterThanOrEqual(.065);
    const crowded = { ...board, elements: [...board.elements, { id: 'next', type: 'test.player', ...spot }] };
    const third = findFreeSpot(crowded, { x: .5, y: .5 });
    for (const element of crowded.elements) expect(Math.hypot(third.x - element.x!, third.y - element.y!)).toBeGreaterThanOrEqual(.065);
  });

  it('ignores what the caller says does not count, such as arrows and zones', () => {
    expect(findFreeSpot(document([.5, .5]), { x: .5, y: .5 }, 1, () => true)).toEqual({ x: .5, y: .5 });
  });

  it('stays inside the surface', () => {
    const spot = findFreeSpot(document([.05, .05]), { x: .05, y: .05 });
    expect(spot.x).toBeGreaterThanOrEqual(.05);
    expect(spot.y).toBeGreaterThanOrEqual(.05);
  });
});

describe('sequence wording', () => {
  it('names attackers with a #, defenders with a D', () => {
    const messages = resolveEditorMessages('en');
    expect(elementName({ id: 'a', type: 'basketball.attacker', data: { number: 1 } }, messages)).toBe('#1');
    expect(elementName({ id: 'd', type: 'basketball.defender', data: { number: 2 } }, messages)).toBe('D2');
  });
});

type BoardInternals = {
  mode: string;
  interactive: boolean;
  permissions: BoardPermissions;
  ui: { selectedIds: string[]; zoom: number; pan: { x: number; y: number } };
  stage: { container(): { style: { touchAction: string } } };
  document: BoardDocument;
  dragSnapshot?: BoardDocument;
  dragCancelled: boolean;
  magnetCandidateById: Map<string, unknown>;
  registry: unknown;
  history: { push(document: BoardDocument): void };
  render(): void;
  emitChange(): void;
  updateTouchAction(): void;
  restoreCancelledDrag(): boolean;
};

type FakeBoard = BoardInternals & Pick<SportsBoard, 'updateMany'>;

const fakeBoard = (overrides: Partial<BoardInternals> = {}): FakeBoard => {
  const board = Object.create(SportsBoard.prototype) as FakeBoard;
  const style = { touchAction: '' };
  Object.assign(board, {
    mode: 'editor',
    interactive: true,
    permissions: { ...MODE_PRESETS.editor },
    ui: { selectedIds: [], zoom: 1, pan: { x: 0, y: 0 } },
    stage: { container: () => ({ style }) },
    document: document([.2, .2], [.6, .6]),
    dragCancelled: false,
    magnetCandidateById: new Map(),
    render: vi.fn(),
    emitChange: vi.fn(),
    ...overrides
  });
  return board;
};

describe('board touch behaviour', () => {
  it('lets the page scroll over a viewer at 100 %, and takes every touch once zoomed or in the editor', () => {
    const viewer = fakeBoard({ mode: 'viewer' });
    viewer.updateTouchAction();
    expect(viewer.stage.container().style.touchAction).toBe('pan-x pan-y');
    viewer.ui.zoom = 2;
    viewer.updateTouchAction();
    expect(viewer.stage.container().style.touchAction).toBe('none');

    const editor = fakeBoard();
    editor.updateTouchAction();
    expect(editor.stage.container().style.touchAction).toBe('none');
  });

  it('puts a dragged player back when a pinch interrupts the drag', () => {
    const before = document([.2, .2]);
    const board = fakeBoard({ dragSnapshot: before, dragCancelled: true });
    board.document.elements[0].x = .9;
    expect(board.restoreCancelledDrag()).toBe(true);
    expect(board.document).toBe(before);
    expect(board.render).toHaveBeenCalledOnce();
    expect(board.restoreCancelledDrag()).toBe(false);
  });
});

describe('grouped updates', () => {
  it('records one history entry, redraws once and emits one change for several elements', () => {
    const registry = new Registry()
      .registerSurface('test.surface', { ratio: 1, render: () => ({}) as never })
      .registerElement('test.player', { render: () => ({}) as never });
    const push = vi.fn();
    const board = fakeBoard({ history: { push }, registry });
    const updated = board.updateMany([{ id: 'e0', patch: { data: { beat: 1 } } }, { id: 'e1', patch: { data: { beat: 2 } } }]);

    expect(updated.map(element => element.data?.beat)).toEqual([1, 2]);
    expect(board.document.elements.map(element => element.data?.beat)).toEqual([1, 2]);
    expect(push).toHaveBeenCalledOnce();
    expect(board.render).toHaveBeenCalledOnce();
    expect(board.emitChange).toHaveBeenCalledOnce();
  });

  it('does nothing for an empty list', () => {
    const board = fakeBoard();
    expect(board.updateMany([])).toEqual([]);
    expect(board.emitChange).not.toHaveBeenCalled();
  });
});

describe('the save shortcut', () => {
  type ShortcutEditor = { options: { showSave?: boolean }; save: () => void; query: () => unknown; handleShortcut: (event: KeyboardEvent) => void };
  const press = (showSave: boolean | undefined) => {
    for (const name of ['HTMLInputElement', 'HTMLTextAreaElement', 'HTMLSelectElement']) vi.stubGlobal(name, class {});
    const editor = Object.create(SportsBoardEditor.prototype) as ShortcutEditor;
    editor.options = { showSave };
    editor.save = vi.fn();
    editor.query = () => ({ open: false, hidden: true });
    const event = { key: 's', metaKey: true, ctrlKey: false, altKey: false, target: null, preventDefault: vi.fn(), stopPropagation: vi.fn() };
    editor.handleShortcut(event as unknown as KeyboardEvent);
    vi.unstubAllGlobals();
    return { editor, event };
  };

  it('saves and keeps the browser away when the Save button is shown', () => {
    const { editor, event } = press(undefined);
    expect(editor.save).toHaveBeenCalledOnce();
    expect(event.preventDefault).toHaveBeenCalled();
    expect(event.stopPropagation).toHaveBeenCalled();
  });

  it('leaves ⌘S to the host page when the Save button is hidden', () => {
    const { editor, event } = press(false);
    expect(editor.save).not.toHaveBeenCalled();
    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(event.stopPropagation).not.toHaveBeenCalled();
  });
});
