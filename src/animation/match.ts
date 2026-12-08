import type { BoardDocument, BoardElement } from '../core/types.js';

/**
 * Pairs each placed element of a step with the same element in another step:
 * same id, else same kind and number (a player drawn again), else the only
 * one of its kind on both sides (a lone ball or coach).
 */
export function matchElements(from: BoardDocument, to: BoardDocument): Map<string, BoardElement> {
  const key = (element: BoardElement): string | null => element.data?.number != null ? `${element.type}#${String(element.data.number)}` : null;
  const placed = (document: BoardDocument): BoardElement[] => document.elements.filter(element => typeof element.x === 'number' && element.type !== 'core.connector');
  const targets = placed(to);
  const sources = placed(from);
  const byId = new Map(targets.map(element => [element.id, element]));
  const byKey = new Map<string, BoardElement>();
  for (const element of targets) {
    const elementKey = key(element);
    if (elementKey && !byKey.has(elementKey)) byKey.set(elementKey, element);
  }
  const ofType = (list: BoardElement[], type: string): BoardElement[] => list.filter(element => element.type === type);
  const map = new Map<string, BoardElement>();
  const used = new Set<string>();
  for (const element of sources) {
    const elementKey = key(element);
    let target = byId.get(element.id) ?? (elementKey ? byKey.get(elementKey) : undefined);
    if (!target && ofType(sources, element.type).length === 1 && ofType(targets, element.type).length === 1) target = ofType(targets, element.type)[0];
    if (target && !used.has(target.id)) {
      map.set(element.id, target);
      used.add(target.id);
    }
  }
  return map;
}
