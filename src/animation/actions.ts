import { CoreElements } from '../core/builtins.js';
import { smoothRoute } from '../core/route.js';
import type { BoardDocument, BoardElement, Endpoint, Point } from '../core/types.js';

/** What a movement arrow does once played. */
export type MovementKind = 'run' | 'dribble' | 'pass' | 'shot' | 'screen';

/** A movement arrow of a step, ready to be played. */
export interface Action {
  id: string;
  kind: MovementKind;
  connector: BoardElement;
  /** Beat (« temps ») stored on the arrow, if any. */
  beat?: number;
}

const KINDS: readonly MovementKind[] = ['run', 'dribble', 'pass', 'shot', 'screen'];
const LINE_KINDS: Record<string, MovementKind> = { solid: 'run', wavy: 'dribble', dashed: 'pass', shot: 'shot', screen: 'screen' };

/** Movements that carry or release the ball. */
export const BALL_KINDS: ReadonlySet<MovementKind> = new Set(['pass', 'dribble', 'shot']);
/** Movements that move the player along the arrow. */
export const MOVE_KINDS: ReadonlySet<MovementKind> = new Set(['run', 'dribble', 'screen']);

/** Distance under which a point "is" a player, relative to the surface width. */
export const NEAR = .075;

export const movementOf = (element: BoardElement): MovementKind | undefined => {
  if (element.type !== CoreElements.connector) return undefined;
  const movement = element.data?.movement;
  if (typeof movement === 'string' && (KINDS as readonly string[]).includes(movement)) return movement as MovementKind;
  return LINE_KINDS[String(element.style?.line ?? '')];
};

export const isBall = (element: BoardElement): boolean => /(^|\.)ball$/.test(element.type);
export const isActor = (element: BoardElement): boolean => /attacker|defender|coach|player|goalkeeper/.test(element.type);
export const isPlaced = (element: BoardElement): boolean => typeof element.x === 'number' && typeof element.y === 'number';

export const explicitBeat = (element: BoardElement): number | undefined => {
  const beat = Number(element.data?.beat);
  return Number.isInteger(beat) && beat > 0 ? beat : undefined;
};

/** A movement arrow drawn only to show an option: it stays on the board and is never played. */
export const isStill = (element: BoardElement): boolean => element.data?.animate === false;

/** Every movement arrow of a document that plays, in drawing order. Still arrows are left out. */
export function actionsOf(document: BoardDocument): Action[] {
  const actions: Action[] = [];
  for (const connector of document.elements) {
    const kind = movementOf(connector);
    if (kind && !isStill(connector)) actions.push({ id: connector.id, kind, connector, beat: explicitBeat(connector) });
  }
  return actions;
}

/** The movement arrows marked as not animated, in drawing order. */
export function stillActionsOf(document: BoardDocument): Action[] {
  const actions: Action[] = [];
  for (const connector of document.elements) {
    const kind = movementOf(connector);
    if (kind && isStill(connector)) actions.push({ id: connector.id, kind, connector });
  }
  return actions;
}

/** Distance in surface-width units, so thresholds look the same on any court shape. */
export const distance = (from: Point, to: Point, ratio: number): number => Math.hypot(to.x - from.x, (to.y - from.y) / ratio);

export const lerp = (from: Point, to: Point, progress: number): Point => ({ x: from.x + (to.x - from.x) * progress, y: from.y + (to.y - from.y) * progress });

export const isElementEndpoint = (endpoint: Endpoint | undefined): endpoint is { element: string } => Boolean(endpoint && 'element' in endpoint);

/** Where a ball sits when held with the given magnet anchor (fractions of the holder's box). */
export function handPosition(holder: BoardElement, at: Point, anchor: Point, ratio: number): Point {
  const width = holder.width ?? .07;
  const height = holder.height ?? .07;
  const box = Math.sqrt(width * height / ratio);
  return { x: at.x + (anchor.x - .5) * box, y: at.y + (anchor.y - .5) * box * ratio };
}

export const LEFT_HAND: Point = { x: .06, y: .28 };
export const RIGHT_HAND: Point = { x: .94, y: .28 };

/** The hand facing where the ball comes from. */
export const handToward = (receiver: Point, from: Point): Point => from.x < receiver.x ? LEFT_HAND : RIGHT_HAND;

/** Smooth route through an arrow's waypoints, in board fractions, drawn like the renderer draws it. */
export function routeFor(connector: BoardElement, start: Point, end: Point, ratio: number, straight = false): Point[] {
  const width = 1000;
  const height = width / ratio;
  const waypoints = straight ? [] : connector.waypoints ?? [];
  const configuredTension = Number(connector.style?.tension);
  const tension = Number.isFinite(configuredTension) ? Math.max(0, Math.min(1, configuredTension)) : waypoints.length ? .5 : 0;
  const pixels = [start, ...waypoints, end].flatMap(point => [point.x * width, point.y * height]);
  return smoothRoute(pixels, tension).map(point => ({ x: point.x / width, y: point.y / height }));
}

/** Length of a route in surface-width units. */
export function routeLength(route: Point[], ratio: number): number {
  let total = 0;
  for (let index = 1; index < route.length; index += 1) total += distance(route[index - 1], route[index], ratio);
  return total;
}

/** Point at a fraction of a route, measured in surface-width units. */
export function routePoint(route: Point[], progress: number, ratio: number): Point {
  if (route.length < 2) return route[0] ?? { x: 0, y: 0 };
  const total = routeLength(route, ratio);
  let left = Math.max(0, Math.min(1, progress)) * total;
  for (let index = 1; index < route.length; index += 1) {
    const step = distance(route[index - 1], route[index], ratio);
    if (left <= step) return lerp(route[index - 1], route[index], step ? left / step : 0);
    left -= step;
  }
  return route.at(-1)!;
}

/** The actor standing closest to a point, within reach. */
export function nearestActor(point: Point, positions: ReadonlyMap<string, Point>, elements: ReadonlyMap<string, BoardElement>, ratio: number, reach = NEAR, except?: string): string | undefined {
  let best: { id: string; distance: number } | undefined;
  for (const [id, position] of positions) {
    if (id === except) continue;
    const element = elements.get(id);
    if (!element || !isActor(element)) continue;
    const gap = distance(point, position, ratio);
    if (gap <= reach && (!best || gap < best.distance)) best = { id, distance: gap };
  }
  return best?.id;
}

export interface Holding { holder: string; anchor: Point }

/** Who holds each ball at the start of a step: the magnet, else a player standing on it. */
export function initialHolders(document: BoardDocument, ratio: number): Map<string, Holding | null> {
  const elements = new Map(document.elements.map(element => [element.id, element]));
  const positions = new Map(document.elements.filter(element => isPlaced(element) && isActor(element)).map(element => [element.id, { x: element.x!, y: element.y! }]));
  const holders = new Map<string, Holding | null>();
  for (const ball of document.elements) {
    if (!isBall(ball)) continue;
    if (ball.attachment && elements.has(ball.attachment.element)) {
      holders.set(ball.id, { holder: ball.attachment.element, anchor: ball.attachment.anchor });
      continue;
    }
    const near = isPlaced(ball) ? nearestActor({ x: ball.x!, y: ball.y! }, positions, elements, ratio, .055) : undefined;
    holders.set(ball.id, near ? { holder: near, anchor: handToward(positions.get(near)!, { x: ball.x!, y: ball.y! }) } : null);
  }
  return holders;
}
