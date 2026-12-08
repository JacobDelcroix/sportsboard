import type { BoardDocument, BoardElement, Point } from '../core/types.js';
import {
  actionsOf,
  BALL_KINDS,
  distance,
  initialHolders,
  isActor,
  isElementEndpoint,
  isPlaced,
  MOVE_KINDS,
  NEAR,
  nearestActor,
  type Action
} from './actions.js';

export interface BeatOptions {
  /** Surface width / height, to measure distances like the eye does. Defaults to 1. */
  ratio?: number;
  /** Beats that must not change (the arrows the coach already ordered). */
  fixed?: ReadonlyMap<string, number>;
}

interface Constraint { action: string; after: string; strict: boolean }

/**
 * Proposes a beat (« temps ») for every movement arrow from how a basketball
 * sequence reads: the ball goes from holder to receiver, a player passes before
 * cutting (give and go), a pass into a cut arrives with the cutter, an arrow
 * drawn from the end of another one comes after it, a player uses a screen
 * once it is set. Fixed beats are kept and the others fit around them.
 */
export function inferBeats(document: BoardDocument, options: BeatOptions = {}): Map<string, number> {
  return analyze(document, options).beats;
}

export interface ActionRole {
  /** The player performing the movement. */
  actor?: string;
  /** For a pass, the player catching it. */
  receiver?: string;
}

/** Who performs each movement and who catches each pass, as the sequence reads them. */
export function actionRoles(document: BoardDocument, options: Omit<BeatOptions, 'fixed'> = {}): Map<string, ActionRole> {
  return analyze(document, options).roles;
}

function analyze(document: BoardDocument, options: BeatOptions): { beats: Map<string, number>; roles: Map<string, ActionRole> } {
  const ratio = options.ratio ?? 1;
  const fixed = options.fixed ?? new Map<string, number>();
  const actions = actionsOf(document);
  const elements = new Map(document.elements.map(element => [element.id, element]));
  const positions = new Map<string, Point>();
  for (const element of document.elements) if (isPlaced(element)) positions.set(element.id, { x: element.x!, y: element.y! });
  const holders = new Set([...initialHolders(document, ratio).values()].filter(holding => holding).map(holding => holding!.holder));

  const pointOf = (endpoint: BoardElement['from']): Point | undefined => {
    if (!endpoint) return undefined;
    return isElementEndpoint(endpoint) ? positions.get(endpoint.element) : endpoint;
  };
  const start = (action: Action): Point | undefined => pointOf(action.connector.from ?? (isPlaced(action.connector) ? { x: action.connector.x!, y: action.connector.y! } : undefined));
  const end = (action: Action): Point | undefined => pointOf(action.connector.to);
  const fromElement = (action: Action): string | undefined => isElementEndpoint(action.connector.from) && elements.has(action.connector.from.element) ? action.connector.from.element : undefined;
  const moves = actions.filter(action => MOVE_KINDS.has(action.kind));
  const constraints: Constraint[] = [];

  // Who performs each arrow: the element it starts from, the player whose
  // movement ends where it starts, or the player standing there.
  const actors = new Map<string, string | undefined>();
  const resolving = new Set<string>();
  const actorOf = (action: Action): string | undefined => {
    if (actors.has(action.id)) return actors.get(action.id);
    if (resolving.has(action.id)) return undefined;
    resolving.add(action.id);
    let actor = fromElement(action);
    const origin = start(action);
    if (!actor && origin) {
      const previous = moves.find(move => move !== action && end(move) && distance(end(move)!, origin, ratio) < NEAR);
      if (previous) {
        actor = actorOf(previous);
        constraints.push({ action: action.id, after: previous.id, strict: true });
      }
    }
    if (!actor && origin) actor = nearestActor(origin, positions, elements, ratio);
    if (!actor && origin && BALL_KINDS.has(action.kind)) {
      const pass = actions.find(other => other !== action && other.kind === 'pass' && end(other) && distance(end(other)!, origin, ratio) < NEAR);
      if (pass) {
        actor = receiverOf(pass);
        constraints.push({ action: action.id, after: pass.id, strict: true });
      }
    }
    resolving.delete(action.id);
    actors.set(action.id, actor);
    return actor;
  };
  // Who catches a pass: the player it points to, or the player whose
  // movement ends where it lands, or the player standing there.
  const receiverOf = (pass: Action): string | undefined => {
    const target = pass.connector.to;
    if (isElementEndpoint(target)) return elements.has(target.element) && isActor(elements.get(target.element)!) ? target.element : undefined;
    const landing = end(pass);
    if (!landing) return undefined;
    const cut = moves.find(move => move.kind !== 'dribble' && end(move) && distance(end(move)!, landing, ratio) < NEAR);
    if (cut) return actorOf(cut);
    return nearestActor(landing, positions, elements, ratio);
  };

  for (const action of actions) actorOf(action);

  for (const action of actions) {
    const actor = actorOf(action);
    if (!actor) continue;
    const holdsBall = holders.has(actor);
    if (BALL_KINDS.has(action.kind) && !holdsBall) {
      // The ball has to reach the player first.
      for (const pass of actions) {
        if (pass !== action && pass.kind === 'pass' && actorOf(pass) !== actor && receiverOf(pass) === actor) constraints.push({ action: action.id, after: pass.id, strict: true });
      }
    }
    if (holdsBall && fromElement(action) === actor) {
      for (const other of actions) {
        if (other === action || actorOf(other) !== actor || fromElement(other) !== actor) continue;
        // Give and go: the holder releases the ball, then cuts.
        if (action.kind === 'run' && (other.kind === 'pass' || other.kind === 'shot')) constraints.push({ action: action.id, after: other.id, strict: true });
        // Dribble first, then pass or shoot.
        if ((action.kind === 'pass' || action.kind === 'shot') && other.kind === 'dribble') constraints.push({ action: action.id, after: other.id, strict: true });
      }
    }
    if (action.kind === 'pass') {
      // A pass into a cut arrives with the cutter.
      const receiver = receiverOf(action);
      if (receiver && !holders.has(receiver)) {
        for (const move of moves) {
          if (move.kind === 'dribble' || actorOf(move) !== receiver) continue;
          const landing = end(action);
          const into = isElementEndpoint(action.connector.to) || (landing && end(move) && distance(landing, end(move)!, ratio) < NEAR);
          if (into) constraints.push({ action: action.id, after: move.id, strict: false });
        }
      }
    }
    if (action.kind === 'screen' && end(action)) {
      const screen = end(action)!;
      for (const other of moves) {
        if (other === action || other.kind === 'screen') continue;
        const otherActor = actorOf(other);
        // The screener rolls once the screen is set.
        if (otherActor === actor && fromElement(other) === actor) {
          constraints.push({ action: other.id, after: action.id, strict: true });
          continue;
        }
        if (otherActor === actor) continue;
        const from = start(other);
        const to = end(other);
        const route = [from, ...(other.connector.waypoints ?? []), to].filter((point): point is Point => Boolean(point));
        if (route.some((point, index) => distance(point, screen, ratio) < NEAR * 1.3 || (index > 0 && segmentDistance(route[index - 1], point, screen, ratio) < NEAR))) {
          constraints.push({ action: other.id, after: action.id, strict: true });
        }
      }
    }
  }

  const beats = new Map(actions.map(action => [action.id, fixed.get(action.id) ?? 1]));
  for (let round = 0; round <= actions.length; round += 1) {
    let changed = false;
    for (const constraint of constraints) {
      if (constraint.action === constraint.after || fixed.has(constraint.action)) continue;
      const minimum = (beats.get(constraint.after) ?? 1) + (constraint.strict ? 1 : 0);
      if ((beats.get(constraint.action) ?? 1) < minimum && minimum <= actions.length + 1) {
        beats.set(constraint.action, minimum);
        changed = true;
      }
    }
    if (!changed) break;
  }
  const roles = new Map(actions.map(action => [action.id, { actor: actorOf(action), receiver: action.kind === 'pass' ? receiverOf(action) : undefined }]));
  return { beats: fixed.size ? beats : compactBeats(beats), roles };
}

/** Beats renumbered 1, 2, 3… without gaps. */
export function compactBeats(beats: ReadonlyMap<string, number>): Map<string, number> {
  const order = [...new Set(beats.values())].sort((a, b) => a - b);
  return new Map([...beats].map(([id, beat]) => [id, order.indexOf(beat) + 1]));
}

/** The beat each arrow is played on: the stored one, else a proposal that fits around the stored ones. */
export function resolveBeats(document: BoardDocument, options: Omit<BeatOptions, 'fixed'> = {}): Map<string, number> {
  const actions = actionsOf(document);
  const fixed = new Map(actions.filter(action => action.beat !== undefined).map(action => [action.id, action.beat!]));
  if (fixed.size === actions.length) return compactBeats(fixed);
  return compactBeats(inferBeats(document, { ...options, fixed }));
}

/** A copy of the document with every movement arrow's beat written down. */
export function withBeats(document: BoardDocument, beats: ReadonlyMap<string, number>): BoardDocument {
  return {
    ...document,
    elements: document.elements.map(element => beats.has(element.id)
      ? { ...element, data: { ...(element.data ?? {}), beat: beats.get(element.id) } }
      : element)
  };
}

const segmentDistance = (from: Point, to: Point, point: Point, ratio: number): number => {
  const ax = from.x, ay = from.y / ratio, bx = to.x, by = to.y / ratio, px = point.x, py = point.y / ratio;
  const dx = bx - ax, dy = by - ay;
  const length = dx * dx + dy * dy;
  const progress = length ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length)) : 0;
  return Math.hypot(px - (ax + dx * progress), py - (ay + dy * progress));
};
