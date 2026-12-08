import { describe, expect, it } from 'vitest';
import { shiftActionBeat } from '../src/editor/sequence.js';
import {
  History,
  isSequenceDocument,
  MAX_SEQUENCE_STEPS,
  Registry,
  toSequence,
  validateSequenceDocument,
  type BoardDocument,
  type SequenceDocument
} from '../src/core/index.js';

const registry = (): Registry => new Registry()
  .registerSurface('test.surface', { ratio: 1, render: () => ({}) as never })
  .registerElement('test.player', { render: () => ({}) as never });

const board = (x = .5): BoardDocument => ({
  schema: 'sportsboard',
  version: 1,
  surface: { type: 'test.surface' },
  elements: [{ id: 'player', type: 'test.player', x, y: .5 }]
});

const sequence = (...documents: BoardDocument[]): SequenceDocument => ({
  schema: 'sportsboard-sequence',
  version: 1,
  steps: documents.map((document, index) => ({ id: `s${index + 1}`, document }))
});

describe('sequence documents', () => {
  it('accepts every step of an exercise in one document', () => {
    const value = sequence(board(.2), board(.6));
    value.steps[1].caption = 'Le relais';
    expect(isSequenceDocument(value)).toBe(true);
    expect(isSequenceDocument(board())).toBe(false);
    expect(() => validateSequenceDocument(value, registry())).not.toThrow();
  });

  it.each([
    ['a duplicate step id', (value: SequenceDocument) => { value.steps[1].id = 's1'; }, 'Duplicate step id'],
    ['a missing step id', (value: SequenceDocument) => { value.steps[0].id = ''; }, 'needs an id'],
    ['a caption that is not text', (value: SequenceDocument) => { (value.steps[0] as { caption?: unknown }).caption = 3; }, 'caption'],
    ['an invalid board', (value: SequenceDocument) => { value.steps[1].document.elements[0].x = 3; }, 'Step 2'],
    ['too many steps', (value: SequenceDocument) => { value.steps = Array.from({ length: MAX_SEQUENCE_STEPS + 1 }, (_, index) => ({ id: `s${index}`, document: board() })); }, 'at most']
  ])('rejects %s', (_label, mutate, message) => {
    const value = sequence(board(.2), board(.6));
    mutate(value);
    expect(() => validateSequenceDocument(value, registry())).toThrow(message);
  });

  it('turns a single board into a one-step sequence', () => {
    const value = toSequence(board(.3));
    expect(value.steps).toHaveLength(1);
    expect(value.steps[0].document.elements[0].x).toBe(.3);
    expect(value.steps[0].id).toMatch(/^step-/);
    expect(toSequence(value)).toEqual(value);
  });
});

describe('history snapshots', () => {
  it('keeps the undo stack of a step while another one is edited', () => {
    const history = new History();
    history.push(board(.1));
    const kept = history.snapshot();
    history.clear();
    expect(history.canUndo).toBe(false);
    history.restore(kept);
    expect(history.undo(board(.2))?.elements[0].x).toBe(.1);
  });
});

describe('moving one action between beats', () => {
  const beats = (entries: Record<string, number>) => new Map(Object.entries(entries));
  const plain = (map: Map<string, number> | null) => map && Object.fromEntries(map);

  it('joins the previous or next beat, so both actions happen together', () => {
    expect(plain(shiftActionBeat(beats({ pass: 1, run: 2 }), 'run', -1))).toEqual({ pass: 1, run: 1 });
    expect(plain(shiftActionBeat(beats({ pass: 1, run: 2 }), 'pass', 1))).toEqual({ pass: 1, run: 1 });
  });

  it('gets a beat of its own when it leaves a shared first or last beat', () => {
    expect(plain(shiftActionBeat(beats({ pass: 1, run: 1 }), 'run', 1))).toEqual({ pass: 1, run: 2 });
    expect(plain(shiftActionBeat(beats({ pass: 1, run: 1, shot: 2 }), 'run', -1))).toEqual({ run: 1, pass: 2, shot: 3 });
  });

  it('closes the beat it leaves empty', () => {
    expect(plain(shiftActionBeat(beats({ pass: 1, run: 2, shot: 3 }), 'run', -1))).toEqual({ pass: 1, run: 1, shot: 2 });
  });

  it('does nothing when the action is alone in the first or last beat', () => {
    expect(shiftActionBeat(beats({ pass: 1, run: 2 }), 'pass', -1)).toBeNull();
    expect(shiftActionBeat(beats({ pass: 1, run: 2 }), 'run', 1)).toBeNull();
    expect(shiftActionBeat(beats({ pass: 1 }), 'missing', 1)).toBeNull();
  });
});
