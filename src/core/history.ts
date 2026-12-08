import type { BoardDocument } from './types.js';

const copy = <T>(value: T): T => structuredClone(value);
/** The undo and redo stacks of a board, to put back after loading another document. */
export interface HistoryState { past: BoardDocument[]; future: BoardDocument[] }

export class History {
  private past: BoardDocument[] = [];
  private future: BoardDocument[] = [];
  constructor(private limit = 100) {}
  push(snapshot: BoardDocument): void { this.past.push(copy(snapshot)); if (this.past.length > this.limit) this.past.shift(); this.future = []; }
  undo(current: BoardDocument): BoardDocument | undefined { const previous = this.past.pop(); if (!previous) return; this.future.push(copy(current)); return copy(previous); }
  redo(current: BoardDocument): BoardDocument | undefined { const next = this.future.pop(); if (!next) return; this.past.push(copy(current)); return copy(next); }
  snapshot(): HistoryState { return { past: copy(this.past), future: copy(this.future) }; }
  restore(state: HistoryState): void { this.past = copy(state.past); this.future = copy(state.future); }
  clear(): void { this.past = []; this.future = []; }
  get canUndo(): boolean { return this.past.length > 0; }
  get canRedo(): boolean { return this.future.length > 0; }
}
