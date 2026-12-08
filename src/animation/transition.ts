import type { BoardDocument, BoardElement, Point } from '../core/types.js';
import { distance, handPosition, isBall, isPlaced, lerp } from './actions.js';
import { matchElements } from './match.js';
import { easeInOut } from './timeline.js';

export interface Transition {
  duration: number;
  frameAt(time: number): BoardDocument;
}

const TRANSITION = 650;

/**
 * Glides from where a step ended to where the next step starts, for what the
 * coach placed differently there (arrowless moves, a ball handed over…).
 * Arrows are hidden meanwhile.
 */
export function buildTransition(from: BoardDocument, to: BoardDocument, options: { ratio?: number; speed?: number } = {}): Transition {
  const ratio = options.ratio ?? 1;
  const speed = options.speed && options.speed > 0 ? options.speed : 1;
  const fromById = new Map(from.elements.map(element => [element.id, element]));
  const toById = new Map(to.elements.map(element => [element.id, element]));
  const pairs = matchElements(from, to);
  const position = (element: BoardElement, byId: ReadonlyMap<string, BoardElement>): Point => {
    if (element.attachment) {
      const holder = byId.get(element.attachment.element);
      if (holder && isPlaced(holder)) return handPosition(holder, { x: holder.x!, y: holder.y! }, element.attachment.anchor, ratio);
    }
    return { x: element.x ?? 0, y: element.y ?? 0 };
  };
  const moves = new Map<string, { from: Point; to: Point; keepAttachment: boolean }>();
  for (const [id, target] of pairs) {
    const source = fromById.get(id)!;
    const start = position(source, fromById);
    const end = position(target, toById);
    // A ball that stays in the same player's hands rides along with them.
    const sameHolder = Boolean(source.attachment && target.attachment && pairs.get(source.attachment.element)?.id === target.attachment.element);
    if (distance(start, end, ratio) > .004) moves.set(id, { from: start, to: end, keepAttachment: sameHolder });
  }
  const duration = moves.size ? TRANSITION / speed : 0;
  const base = from.elements.filter(element => element.type !== 'core.connector');
  return {
    duration,
    frameAt(time: number): BoardDocument {
      const progress = easeInOut(duration ? Math.max(0, Math.min(1, time / duration)) : 1);
      return {
        ...from,
        elements: base.map(element => {
          const move = moves.get(element.id);
          if (!move) return element;
          if (isBall(element) && move.keepAttachment) return element;
          const at = lerp(move.from, move.to, progress);
          const next: BoardElement = { ...element, x: at.x, y: at.y };
          if (isBall(element)) delete next.attachment;
          return next;
        })
      };
    }
  };
}
