import type { Registry } from './registry.js';
import type { BoardDocument } from './types.js';
import { validateBoardDocument } from './validation.js';

/** One step (« étape ») of a sequence: a regular board document with a stable id and a title. */
export interface SequenceStep {
  id: string;
  caption?: string;
  document: BoardDocument;
}

/** Every step of an exercise or a play, in order, edited and saved as one JSON document. */
export interface SequenceDocument {
  schema: 'sportsboard-sequence';
  version: 1;
  steps: SequenceStep[];
}

export const MAX_SEQUENCE_STEPS = 60;

export function isSequenceDocument(value: unknown): value is SequenceDocument {
  return typeof value === 'object' && value !== null && (value as { schema?: unknown }).schema === 'sportsboard-sequence';
}

/** Throws when the sequence or one of its steps is not valid. */
export function validateSequenceDocument(value: unknown, registry: Registry): asserts value is SequenceDocument {
  if (!isSequenceDocument(value)) throw new Error('Sequence schema must be "sportsboard-sequence"');
  if (value.version !== 1) throw new Error('Unsupported sequence version');
  if (!Array.isArray(value.steps)) throw new Error('Sequence steps must be an array');
  if (value.steps.length > MAX_SEQUENCE_STEPS) throw new Error(`A sequence holds at most ${MAX_SEQUENCE_STEPS} steps`);
  const ids = new Set<string>();
  value.steps.forEach((step, index) => {
    if (typeof step !== 'object' || step === null) throw new Error(`Step ${index + 1} is not an object`);
    if (typeof step.id !== 'string' || !step.id) throw new Error(`Step ${index + 1} needs an id`);
    if (ids.has(step.id)) throw new Error(`Duplicate step id: ${step.id}`);
    ids.add(step.id);
    if (step.caption !== undefined && typeof step.caption !== 'string') throw new Error(`Step ${index + 1} caption must be a string`);
    try { validateBoardDocument(step.document, registry); }
    catch (error) { throw new Error(`Step ${index + 1}: ${(error as Error).message}`); }
  });
}

let counter = 0;
/** A new step id, unique in the page. */
export const sequenceStepId = (): string => `step-${Date.now().toString(36)}-${(counter++).toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

/** A sequence from a sequence or a single document (which becomes its only step). */
export function toSequence(value: SequenceDocument | BoardDocument): SequenceDocument {
  if (isSequenceDocument(value)) return structuredClone(value);
  return { schema: 'sportsboard-sequence', version: 1, steps: [{ id: sequenceStepId(), document: structuredClone(value) }] };
}
