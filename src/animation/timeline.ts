import type { BoardDocument, BoardElement, Point } from '../core/types.js';
import {
  actionsOf,
  distance,
  handPosition,
  handToward,
  initialHolders,
  isBall,
  isElementEndpoint,
  isPlaced,
  isStill,
  lerp,
  MOVE_KINDS,
  NEAR,
  nearestActor,
  routeFor,
  routeLength,
  routePoint,
  type Action,
  type Holding
} from './actions.js';
import { resolveBeats } from './beats.js';
import { matchElements } from './match.js';

export interface TimelineOptions {
  /** Surface width / height. Defaults to 1. */
  ratio?: number;
  /** The next step: elements moved there without an arrow glide during this step. */
  next?: BoardDocument;
  /** Beats to use instead of the stored/proposed ones. */
  beats?: ReadonlyMap<string, number>;
  /** Playback speed multiplier. Defaults to 1. */
  speed?: number;
}

export interface TimelineBeat { beat: number; start: number; end: number }

export interface Timeline {
  /** Total duration in milliseconds. */
  duration: number;
  beats: TimelineBeat[];
  /** The step as it looks `time` milliseconds in. */
  frameAt(time: number): BoardDocument;
  /** Where everyone stands once every arrow is played, arrows removed. */
  endState(): BoardDocument;
  /** The beat being played at `time`, if any. */
  beatAt(time: number): number | undefined;
}

/** Player speed and ball speed, in surface widths per second. */
const PLAYER_SPEED = .36;
const BALL_SPEED = 1;
const MOVE_MIN = 550;
const MOVE_MAX = 1700;
const PASS_MIN = 420;
const PASS_MAX = 900;
const SHOT_FLIGHT = 950;
const SHOT_SETTLE = 380;
const BEAT_GAP = 160;
const EMPTY_BEAT = 450;

interface MoveTrack { element: string; route: Point[]; start: number; end: number }
interface BallTrack {
  ball: string;
  route: Point[];
  start: number;
  end: number;
  kind: 'pass' | 'shot';
  /** Who has the ball once it lands; null leaves it free where it lands. */
  result: Holding | null;
}
interface ArrowWindow { start: number; end: number; frozenFrom?: Point }

export const easeInOut = (progress: number): number => -(Math.cos(Math.PI * progress) - 1) / 2;
const easeOut = (progress: number): number => 1 - Math.pow(1 - progress, 2);
const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

/**
 * Plays a step's arrows beat after beat: players follow their arrows, the ball
 * follows passes, dribbles and shots, each arrow is consumed while played.
 */
export function buildTimeline(document: BoardDocument, options: TimelineOptions = {}): Timeline {
  const ratio = options.ratio ?? 1;
  const speed = options.speed && options.speed > 0 ? options.speed : 1;
  const actions = actionsOf(document);
  const beats = options.beats ?? resolveBeats(document, { ratio });
  const elements = new Map(document.elements.map(element => [element.id, element]));
  const positions = new Map<string, Point>();
  for (const element of document.elements) if (isPlaced(element) && element.type !== 'core.connector') positions.set(element.id, { x: element.x!, y: element.y! });
  const holders = initialHolders(document, ratio);
  const freeBalls = new Map<string, Point>();
  for (const [ball, holding] of holders) if (!holding) freeBalls.set(ball, positions.get(ball)!);

  const moveTracks: MoveTrack[] = [];
  const ballTracks: BallTrack[] = [];
  const windows = new Map<string, ArrowWindow>();
  const timelineBeats: TimelineBeat[] = [];
  const ms = (value: number): number => value / speed;

  const endpoint = (value: BoardElement['to'], at: ReadonlyMap<string, Point>): Point | undefined => {
    if (!value) return undefined;
    return isElementEndpoint(value) ? at.get(value.element) : value;
  };
  const ballHeldBy = (actor: string): string | undefined => {
    for (const [ball, holding] of holders) if (holding?.holder === actor) return ball;
    return undefined;
  };

  const order = [...new Set(actions.map(action => beats.get(action.id) ?? 1))].sort((a, b) => a - b);
  let clock = 0;
  for (const beat of order) {
    const playing = actions.filter(action => (beats.get(action.id) ?? 1) === beat);
    const startPositions = new Map(positions);
    const beatStart = clock;

    // 1. Players follow their arrows, all together.
    const moved = new Map<string, { route: Point[]; action: Action }>();
    let moveDuration = 0;
    for (const action of playing) {
      if (!MOVE_KINDS.has(action.kind)) continue;
      const actor = actorAt(action, startPositions);
      const from = actor ? startPositions.get(actor) : undefined;
      const to = endpoint(action.connector.to, startPositions);
      if (!actor || !from || !to || moved.has(actor)) continue;
      const route = routeFor(action.connector, from, to, ratio);
      moved.set(actor, { route, action });
      moveDuration = Math.max(moveDuration, routeLength(route, ratio) / PLAYER_SPEED * 1000);
    }
    if (moved.size) moveDuration = ms(clamp(moveDuration, MOVE_MIN, MOVE_MAX));
    const moveEnd = beatStart + moveDuration;
    for (const [actor, { route, action }] of moved) {
      moveTracks.push({ element: actor, route, start: beatStart, end: moveEnd });
      windows.set(action.id, { start: beatStart, end: moveEnd, frozenFrom: route[0] });
      positions.set(actor, route.at(-1)!);
    }

    // 2. The ball is released: passes and shots, each once its passer has the ball.
    let beatEnd = moveEnd;
    const ready = new Map<string, number>();
    for (const actor of moved.keys()) ready.set(actor, moveEnd);
    const releases = playing.filter(action => action.kind === 'pass' || action.kind === 'shot');
    const pending = [...releases];
    for (let round = 0; pending.length && round <= releases.length; round += 1) {
      for (const action of [...pending]) {
        const actor = actorAt(action, positions) ?? holderNear(action, positions);
        let ball = actor ? ballHeldBy(actor) : undefined;
        if (!ball && actor) ball = freeBallNear(positions.get(actor)!);
        const waitingForBall = !ball && actor && releases.some(other => other !== action && pending.includes(other) && receiverOf(other, positions) === actor);
        if (waitingForBall && round < releases.length) continue;
        pending.splice(pending.indexOf(action), 1);
        const releaseAt = Math.max(actor ? ready.get(actor) ?? beatStart : beatStart, beatStart);
        if (!actor || !ball) {
          windows.set(action.id, { start: releaseAt, end: releaseAt + ms(PASS_MIN * 1.6) });
          beatEnd = Math.max(beatEnd, releaseAt + ms(PASS_MIN * 1.6));
          continue;
        }
        const actorElement = elements.get(actor)!;
        const holding = holders.get(ball);
        const origin = holding ? handPosition(actorElement, positions.get(actor)!, holding.anchor, ratio) : positions.get(ball) ?? positions.get(actor)!;
        if (action.kind === 'shot') {
          const target = endpoint(action.connector.to, positions) ?? { x: .5, y: .08 };
          const end = releaseAt + ms(SHOT_FLIGHT);
          ballTracks.push({ ball, route: [origin, target], start: releaseAt, end, kind: 'shot', result: null });
          windows.set(action.id, { start: releaseAt, end });
          holders.set(ball, null);
          positions.set(ball, target);
          beatEnd = Math.max(beatEnd, end + ms(SHOT_SETTLE));
          continue;
        }
        const receiver = receiverOf(action, positions);
        const receiverAt = receiver ? positions.get(receiver)! : undefined;
        const anchor = receiverAt ? handToward(receiverAt, origin) : undefined;
        const landing = receiver && receiverAt && anchor
          ? handPosition(elements.get(receiver)!, receiverAt, anchor, ratio)
          : endpoint(action.connector.to, positions) ?? origin;
        const route = routeFor(action.connector, origin, landing, ratio, isElementEndpoint(action.connector.to));
        const flight = ms(clamp(routeLength(route, ratio) / BALL_SPEED * 1000, PASS_MIN, PASS_MAX));
        // A pass into a cut leaves early enough to land with the cutter.
        const leadStart = receiver && moved.has(receiver) ? moveEnd - flight : releaseAt;
        const start = Math.max(releaseAt, leadStart);
        const end = start + flight;
        ballTracks.push({ ball, route, start, end, kind: 'pass', result: receiver && anchor ? { holder: receiver, anchor } : null });
        windows.set(action.id, { start, end });
        holders.set(ball, receiver && anchor ? { holder: receiver, anchor } : null);
        if (!receiver) positions.set(ball, landing);
        if (receiver) ready.set(receiver, Math.max(ready.get(receiver) ?? beatStart, end));
        beatEnd = Math.max(beatEnd, end);
      }
    }
    if (beatEnd === beatStart) beatEnd = beatStart + ms(EMPTY_BEAT);
    timelineBeats.push({ beat, start: beatStart, end: beatEnd });
    clock = beatEnd + ms(BEAT_GAP);
  }
  const duration = timelineBeats.length ? timelineBeats.at(-1)!.end : 0;

  // Elements moved to a new place in the next step without an arrow glide meanwhile.
  const glides = new Map<string, { from: Point; to: Point }>();
  if (options.next && duration > 0) {
    const tracked = new Set(moveTracks.map(track => track.element));
    for (const [id, target] of matchElements(document, options.next)) {
      const element = elements.get(id);
      const from = positions.get(id);
      if (!element || !from || tracked.has(id) || isBall(element) || !isPlaced(target)) continue;
      const to = { x: target.x!, y: target.y! };
      if (distance(from, to, ratio) > .003) glides.set(id, { from, to });
    }
  }

  const initial = initialHolders(document, ratio);

  function actorAt(action: Action, at: ReadonlyMap<string, Point>): string | undefined {
    const from = action.connector.from;
    if (isElementEndpoint(from)) return elements.has(from.element) ? from.element : undefined;
    const origin = from ?? (isPlaced(action.connector) ? { x: action.connector.x!, y: action.connector.y! } : undefined);
    return origin ? nearestActor(origin, at, elements, ratio, NEAR * 1.2) : undefined;
  }
  function holderNear(action: Action, at: ReadonlyMap<string, Point>): string | undefined {
    const from = action.connector.from;
    if (!from || isElementEndpoint(from)) return undefined;
    let best: { id: string; gap: number } | undefined;
    for (const holding of holders.values()) {
      if (!holding) continue;
      const position = at.get(holding.holder);
      const gap = position ? distance(position, from, ratio) : Infinity;
      if (gap < NEAR * 2 && (!best || gap < best.gap)) best = { id: holding.holder, gap };
    }
    return best?.id;
  }
  function freeBallNear(point: Point): string | undefined {
    for (const [ball, holding] of holders) {
      const position = positions.get(ball);
      if (!holding && position && distance(position, point, ratio) < NEAR) return ball;
    }
    return undefined;
  }
  function receiverOf(action: Action, at: ReadonlyMap<string, Point>): string | undefined {
    const to = action.connector.to;
    if (isElementEndpoint(to)) return elements.has(to.element) && !isBall(elements.get(to.element)!) ? to.element : undefined;
    return to ? nearestActor(to, at, elements, ratio, NEAR * 1.2, actorAt(action, at)) : undefined;
  }

  const drawn = new Map<string, Point>();
  for (const element of document.elements) if (isPlaced(element) && element.type !== 'core.connector') drawn.set(element.id, { x: element.x!, y: element.y! });
  /** A still arrow stays as drawn: an end tied to a player who moves stays where the player stood. */
  function pinned(connector: BoardElement, now: ReadonlyMap<string, Point>): BoardElement {
    const pin = (endpoint: BoardElement['from']): BoardElement['from'] => {
      if (!isElementEndpoint(endpoint)) return endpoint;
      const start = drawn.get(endpoint.element);
      const current = now.get(endpoint.element);
      return start && current && (start.x !== current.x || start.y !== current.y) ? { x: start.x, y: start.y } : endpoint;
    };
    const from = pin(connector.from);
    const to = pin(connector.to);
    return from === connector.from && to === connector.to ? connector : { ...connector, from, to };
  }

  function frameAt(time: number): BoardDocument {
    const t = clamp(time, 0, duration);
    const now = new Map<string, Point>();
    for (const element of document.elements) if (isPlaced(element) && element.type !== 'core.connector') now.set(element.id, { x: element.x!, y: element.y! });
    for (const track of moveTracks) {
      if (t < track.start) continue;
      const progress = track.end > track.start ? easeInOut(clamp((t - track.start) / (track.end - track.start), 0, 1)) : 1;
      now.set(track.element, routePoint(track.route, progress, ratio));
    }
    for (const [id, glide] of glides) now.set(id, lerp(glide.from, glide.to, easeInOut(duration ? t / duration : 1)));

    const ballState = new Map<string, { holding: Holding | null; at?: Point; scale?: number }>();
    for (const [ball, holding] of initial) ballState.set(ball, { holding, at: holding ? undefined : now.get(ball) });
    for (const track of ballTracks) {
      if (t < track.start) continue;
      if (t >= track.end) {
        ballState.set(track.ball, { holding: track.result, at: track.result ? undefined : track.route.at(-1) });
        continue;
      }
      const progress = clamp((t - track.start) / (track.end - track.start), 0, 1);
      if (track.kind === 'shot') {
        const along = lerp(track.route[0], track.route.at(-1)!, easeOut(progress));
        const height = .035 + distance(track.route[0], track.route.at(-1)!, ratio) * .16;
        const lift = Math.sin(Math.PI * progress);
        ballState.set(track.ball, { holding: null, at: { x: along.x, y: along.y - lift * height * ratio }, scale: 1 + lift * .55 });
      } else {
        ballState.set(track.ball, { holding: null, at: routePoint(track.route, progress, ratio) });
      }
    }

    const result: BoardElement[] = [];
    for (const element of document.elements) {
      if (element.type === 'core.connector') {
        const window = windows.get(element.id);
        if (!window && isStill(element)) { result.push(pinned(element, now)); continue; }
        if (!window || t < window.start) { result.push(element); continue; }
        if (t >= window.end) continue;
        const progress = easeInOut(clamp((t - window.start) / (window.end - window.start), 0, 1));
        const consumed: BoardElement = { ...element, style: { ...(element.style ?? {}), trimStart: progress } };
        if (window.frozenFrom) consumed.from = window.frozenFrom;
        result.push(consumed);
        continue;
      }
      const state = ballState.get(element.id);
      if (state) {
        const ball: BoardElement = { ...element };
        delete ball.attachment;
        if (state.holding && now.has(state.holding.holder)) {
          ball.attachment = { element: state.holding.holder, anchor: state.holding.anchor };
          const holder = elements.get(state.holding.holder)!;
          const hand = handPosition(holder, now.get(state.holding.holder)!, state.holding.anchor, ratio);
          ball.x = hand.x;
          ball.y = hand.y;
        } else if (state.at) {
          ball.x = state.at.x;
          ball.y = state.at.y;
        }
        if (state.scale && state.scale !== 1) {
          ball.width = (element.width ?? .042) * state.scale;
          ball.height = (element.height ?? .042) * state.scale;
        }
        result.push(ball);
        continue;
      }
      const position = now.get(element.id);
      result.push(position && (position.x !== element.x || position.y !== element.y) ? { ...element, x: position.x, y: position.y } : element);
    }
    return { ...document, elements: result };
  }

  function endState(): BoardDocument {
    const frame = frameAt(duration);
    const played = new Set(actions.map(action => action.id));
    return { ...frame, elements: frame.elements.filter(element => !played.has(element.id) && element.type !== 'core.connector') };
  }

  function beatAt(time: number): number | undefined {
    return timelineBeats.find(beat => time >= beat.start && time < beat.end + ms(BEAT_GAP))?.beat;
  }

  return { duration, beats: timelineBeats, frameAt, endState, beatAt };
}
