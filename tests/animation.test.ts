import { describe, expect, it } from 'vitest';
import type { BoardDocument, BoardElement } from '../src/core/index.js';
import { actionsOf, buildTimeline, buildTransition, inferBeats, resolveBeats, stillActionsOf, StepPlayer, withBeats, type StepPlayerState } from '../src/animation/index.js';

const attacker = (id: string, x: number, y: number, number: number): BoardElement => ({ id, type: 'basketball.attacker', x, y, data: { number } });
const ball = (holder: string): BoardElement => ({ id: 'ball', type: 'basketball.ball', x: 0, y: 0, attachment: { element: holder, anchor: { x: .94, y: .28 } } });
const arrow = (id: string, movement: string, from: BoardElement['from'], to: BoardElement['to'], extra: Partial<BoardElement> = {}): BoardElement => ({
  id, type: 'core.connector', from, to, data: { movement }, ...extra
});
const doc = (...elements: BoardElement[]): BoardDocument => ({ schema: 'sportsboard', version: 1, surface: { type: 'basketball.halfcourt' }, elements });
const find = (document: BoardDocument, id: string): BoardElement | undefined => document.elements.find(element => element.id === id);

describe('beat proposals', () => {
  it('orders two passes in the same step along the ball', () => {
    const document = doc(
      attacker('p1', .5, .8, 1), attacker('p2', .2, .6, 2), attacker('p3', .8, .6, 3), ball('p1'),
      arrow('second', 'pass', { element: 'p2' }, { element: 'p3' }),
      arrow('first', 'pass', { element: 'p1' }, { element: 'p2' })
    );
    const beats = inferBeats(document);
    expect(beats.get('first')).toBe(1);
    expect(beats.get('second')).toBe(2);
  });

  it('plays a give and go: pass first, then the cut, the pass back arriving with the cutter, then the shot', () => {
    const document = doc(
      attacker('p1', .5, .8, 1), attacker('p2', .2, .6, 2), ball('p1'),
      arrow('pass', 'pass', { element: 'p1' }, { element: 'p2' }),
      arrow('cut', 'run', { element: 'p1' }, { x: .5, y: .25 }),
      arrow('back', 'pass', { element: 'p2' }, { x: .5, y: .25 }),
      arrow('shot', 'shot', { x: .5, y: .25 }, { x: .5, y: .08 })
    );
    const beats = inferBeats(document);
    expect(beats.get('pass')).toBe(1);
    expect(beats.get('cut')).toBe(2);
    expect(beats.get('back')).toBe(2);
    expect(beats.get('shot')).toBe(3);
  });

  it('keeps the beats the coach chose and fits new arrows around them', () => {
    const document = doc(
      attacker('p1', .5, .8, 1), attacker('p2', .2, .6, 2), ball('p1'),
      arrow('cut', 'run', { element: 'p2' }, { x: .3, y: .3 }, { data: { movement: 'run', beat: 3 } }),
      arrow('pass', 'pass', { element: 'p1' }, { x: .3, y: .3 })
    );
    const beats = resolveBeats(document);
    expect(beats.get('cut')).toBe(1);
    expect(beats.get('pass')).toBe(1);
    const stored = withBeats(document, new Map([['cut', 2], ['pass', 1]]));
    expect(resolveBeats(stored)).toEqual(new Map([['cut', 2], ['pass', 1]]));
  });

  it('lets the ball handler use a screen once it is set', () => {
    const document = doc(
      attacker('p1', .5, .7, 1), attacker('p5', .3, .4, 5), ball('p1'),
      arrow('screen', 'screen', { element: 'p5' }, { x: .45, y: .62 }),
      arrow('drive', 'dribble', { element: 'p1' }, { x: .3, y: .35 }, { waypoints: [{ x: .4, y: .6 }] })
    );
    const beats = inferBeats(document);
    expect(beats.get('screen')).toBe(1);
    expect(beats.get('drive')).toBe(2);
  });
});

describe('timeline', () => {
  const layup = doc(
    attacker('p1', .5, .8, 1), attacker('p2', .2, .6, 2), ball('p1'),
    arrow('pass', 'pass', { element: 'p1' }, { element: 'p2' }, { data: { movement: 'pass', beat: 1 } }),
    arrow('drive', 'dribble', { element: 'p2' }, { x: .42, y: .22 }, { data: { movement: 'dribble', beat: 2 } }),
    arrow('shot', 'shot', { x: .42, y: .22 }, { x: .5, y: .08 }, { data: { movement: 'shot', beat: 3 } })
  );

  it('sends the ball along the pass, lets the receiver dribble with it, then shoots it', () => {
    const timeline = buildTimeline(layup, { ratio: 1.2 });
    expect(timeline.beats.map(beat => beat.beat)).toEqual([1, 2, 3]);
    const [pass, drive, shot] = timeline.beats;

    const midPass = timeline.frameAt((pass.start + pass.end) / 2);
    const flying = find(midPass, 'ball')!;
    expect(flying.attachment).toBeUndefined();
    expect(flying.x!).toBeGreaterThan(.2);
    expect(flying.x!).toBeLessThan(.55);

    const midDrive = timeline.frameAt((drive.start + drive.end) / 2);
    expect(find(midDrive, 'ball')!.attachment?.element).toBe('p2');
    expect(find(midDrive, 'p2')!.y!).toBeLessThan(.6);
    expect(find(midDrive, 'pass')).toBeUndefined();
    expect(find(midDrive, 'drive')!.style?.trimStart).toBeGreaterThan(0);

    const midShot = timeline.frameAt(shot.start + 400);
    const shotBall = find(midShot, 'ball')!;
    expect(shotBall.attachment).toBeUndefined();
    expect(shotBall.width!).toBeGreaterThan(.042);

    const end = timeline.endState();
    expect(find(end, 'ball')!.attachment).toBeUndefined();
    expect(find(end, 'ball')!.y!).toBeCloseTo(.08, 2);
    expect(find(end, 'p2')!.x!).toBeCloseTo(.42, 2);
    expect(end.elements.some(element => element.type === 'core.connector')).toBe(false);
  });

  it('plays the arrows of a last step too: a layup on its own is animated', () => {
    const timeline = buildTimeline(layup, { ratio: 1.2 });
    expect(timeline.duration).toBeGreaterThan(2000);
    expect(timeline.beatAt(timeline.beats[2].start + 10)).toBe(3);
  });

  it('times a pass into a cut to land with the cutter', () => {
    const document = doc(
      attacker('p1', .5, .8, 1), attacker('p2', .2, .5, 2), ball('p1'),
      arrow('cut', 'run', { element: 'p2' }, { x: .45, y: .25 }),
      arrow('lead', 'pass', { element: 'p1' }, { x: .45, y: .25 })
    );
    const timeline = buildTimeline(document);
    expect(timeline.beats).toHaveLength(1);
    const end = timeline.endState();
    expect(find(end, 'ball')!.attachment?.element).toBe('p2');
    const early = timeline.frameAt(80);
    expect(find(early, 'ball')!.attachment?.element).toBe('p1');
  });

  it('glides players moved without an arrow in the next step', () => {
    const first = doc(attacker('p1', .5, .8, 1), { id: 'd1', type: 'basketball.defender', x: .5, y: .7, data: { number: 1 } }, arrow('cut', 'run', { element: 'p1' }, { x: .5, y: .3 }));
    const next = doc(attacker('p1', .5, .3, 1), { id: 'd1', type: 'basketball.defender', x: .5, y: .4, data: { number: 1 } });
    const timeline = buildTimeline(first, { next });
    const middle = timeline.frameAt(timeline.duration / 2);
    expect(find(middle, 'd1')!.y!).toBeLessThan(.7);
    expect(find(middle, 'd1')!.y!).toBeGreaterThan(.4);
    expect(buildTransition(timeline.endState(), next).duration).toBe(0);
  });

  it('is still for a step without arrows', () => {
    expect(buildTimeline(doc(attacker('p1', .5, .5, 1))).duration).toBe(0);
  });
});

describe('step player', () => {
  const board = () => {
    const frames: BoardDocument[] = [];
    return { frames, target: { registry: { getSurface: () => ({ ratio: 1 }) } as never, showFrame: (frame: BoardDocument) => { frames.push(frame); }, endFrame: () => {} } };
  };
  const first = doc(attacker('p1', .5, .8, 1), arrow('cut', 'run', { element: 'p1' }, { x: .5, y: .3 }));
  const second = doc(attacker('p1', .5, .3, 1), arrow('cut2', 'run', { element: 'p1' }, { x: .2, y: .3 }));

  it('shows the first step as drawn again once the whole sequence has played', async () => {
    const { frames, target } = board();
    const player = new StepPlayer(target, [first, second], { hold: 0, reducedMotion: true });
    const states: StepPlayerState[] = [];
    player.addEventListener('statechange', event => states.push((event as CustomEvent<StepPlayerState>).detail));
    await player.play();
    expect(frames.at(-1)).toEqual(first);
    expect(player.state).toMatchObject({ step: 0, playing: false });
    expect(states.at(-1)).toMatchObject({ step: 0, playing: false });
  });

  it('comes back to the drawn step when a single step is animated', async () => {
    const { frames, target } = board();
    const player = new StepPlayer(target, [first], { hold: 0, reducedMotion: true });
    await player.play();
    expect(frames.at(-1)).toEqual(first);
    expect(frames.some(frame => find(frame, 'p1')?.y !== .8)).toBe(true);
  });

  it('stays where it stopped when stopped mid-way', async () => {
    const { frames, target } = board();
    const player = new StepPlayer(target, [first, second], { hold: 5, reducedMotion: true });
    const playing = player.play();
    await new Promise(resolve => setTimeout(resolve, 8));
    player.stop();
    await playing;
    await new Promise(resolve => setTimeout(resolve, 30));
    expect(frames.at(-1)).not.toEqual(first);
  });
});

describe('still arrows (not animated)', () => {
  const still = (element: BoardElement): BoardElement => ({ ...element, data: { ...(element.data ?? {}), animate: false } });
  const option = () => doc(
    attacker('p1', .5, .8, 1), attacker('p2', .2, .6, 2), attacker('p3', .8, .6, 3), ball('p1'),
    arrow('pass', 'pass', { element: 'p1' }, { element: 'p2' }),
    still(arrow('option', 'pass', { element: 'p1' }, { element: 'p3' })),
    arrow('shot', 'shot', { element: 'p2' }, { x: .5, y: .05 })
  );

  it('leaves them out of the played movements and lists them apart', () => {
    expect(actionsOf(option()).map(action => action.id)).toEqual(['pass', 'shot']);
    expect(stillActionsOf(option()).map(action => action.id)).toEqual(['option']);
  });

  it('gives them no beat and does not let them change who has the ball', () => {
    const beats = resolveBeats(option());
    expect(beats.has('option')).toBe(false);
    expect(beats.get('pass')).toBe(1);
    expect(beats.get('shot')).toBe(2);
  });

  it('keeps them drawn while the step plays, then drops them with the other arrows', () => {
    const timeline = buildTimeline(option());
    const middle = timeline.frameAt(timeline.duration / 2);
    expect(find(middle, 'option')).toEqual(find(option(), 'option'));
    expect(find(timeline.frameAt(timeline.duration), 'option')).toEqual(find(option(), 'option'));
    expect(find(timeline.endState(), 'option')).toBeUndefined();
  });

  it('plays nothing when every arrow is still', () => {
    const document = doc(attacker('p1', .5, .8, 1), still(arrow('cut', 'run', { element: 'p1' }, { x: .5, y: .3 })));
    const timeline = buildTimeline(document);
    expect(timeline.beats).toEqual([]);
    expect(find(timeline.frameAt(timeline.duration), 'p1')).toMatchObject({ x: .5, y: .8 });
  });
});

describe('still arrows while players glide to the next step', () => {
  it('keeps a still arrow where it was drawn when its player moves', () => {
    const first = doc(
      attacker('p1', .3, .8, 1), attacker('p3', .7, .8, 3),
      arrow('cut', 'run', { element: 'p1' }, { x: .3, y: .3 }),
      { ...arrow('option', 'run', { element: 'p3' }, { x: .7, y: .3 }), data: { movement: 'run', animate: false } }
    );
    const next = doc(attacker('p1', .3, .3, 1), attacker('p3', .7, .3, 3));
    const timeline = buildTimeline(first, { next });
    const middle = timeline.frameAt(timeline.duration / 2);
    expect(find(middle, 'p3')!.y).toBeLessThan(.8);
    expect(find(middle, 'option')!.from).toEqual({ x: .7, y: .8 });
    expect(find(timeline.frameAt(0), 'option')!.from).toEqual({ element: 'p3' });
  });
});
