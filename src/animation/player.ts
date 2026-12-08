import type { BoardDocument } from '../core/types.js';
import type { Registry } from '../core/registry.js';
import { buildTimeline, type Timeline } from './timeline.js';
import { buildTransition } from './transition.js';

/** Plain copies: documents coming from reactive frameworks (Alpine, Vue…) are proxies that cannot be cloned. */
const plain = (documents: BoardDocument[]): BoardDocument[] => JSON.parse(JSON.stringify(documents)) as BoardDocument[];

/** What the player needs from a board: SportsBoard fits. */
export interface FrameTarget {
  readonly registry: Registry;
  showFrame(frame: BoardDocument): void;
  endFrame(redraw?: boolean): void;
}

export interface StepPlayerOptions {
  /** Playback speed multiplier. Defaults to 1. */
  speed?: number;
  /** Pause on each step, its arrows shown, before they are played (ms). */
  hold?: number;
  /** Skip motion (prefers-reduced-motion): steps are shown one after the other. */
  reducedMotion?: boolean;
}

export interface StepPlayerState {
  step: number;
  /** The beat being played, if any. */
  beat: number | undefined;
  /** How many beats the current step has. */
  beats: number;
  playing: boolean;
}

/**
 * Plays the steps of an exercise or play on a board: each step's arrows are
 * played beat after beat, then the board glides to the next step and goes on.
 * Emits `statechange` with a StepPlayerState.
 */
export class StepPlayer extends EventTarget {
  private documents: BoardDocument[];
  private options: StepPlayerOptions;
  private current = 0;
  private beat: number | undefined;
  private playing = false;
  private run = 0;
  private timelines = new Map<number, Timeline>();

  constructor(private readonly board: FrameTarget, documents: BoardDocument[], options: StepPlayerOptions = {}) {
    super();
    this.documents = plain(documents);
    this.options = options;
  }

  get state(): StepPlayerState {
    return { step: this.current, beat: this.beat, beats: this.timeline(this.current)?.beats.length ?? 0, playing: this.playing };
  }

  get count(): number { return this.documents.length; }

  setDocuments(documents: BoardDocument[]): void {
    this.stop();
    this.documents = plain(documents);
    this.timelines.clear();
    this.current = Math.min(this.current, Math.max(0, documents.length - 1));
  }

  /** The timeline of a step's arrows. */
  timeline(step: number): Timeline | undefined {
    const document = this.documents[step];
    if (!document) return undefined;
    if (!this.timelines.has(step)) {
      this.timelines.set(step, buildTimeline(document, { ratio: this.ratio(document), next: this.documents[step + 1], speed: this.options.speed }));
    }
    return this.timelines.get(step);
  }

  /** Shows a step as drawn, arrows included. */
  show(step: number): void {
    this.stop();
    this.current = this.clampStep(step);
    this.board.showFrame(this.documents[this.current]);
    this.emit();
  }

  toggle(): Promise<void> { return this.playing ? Promise.resolve(this.stop()) : this.play(); }

  /** Plays from the current step to the last one. */
  async play(): Promise<void> {
    const run = this.start();
    try { await this.playFrom(run); }
    catch (error) { console.error(error); this.finish(run); }
  }

  private async playFrom(run: number): Promise<void> {
    const live = (): boolean => this.run === run;
    const last = this.documents.length - 1;
    if (last < 0) return this.finish(run);
    if (this.current >= last && this.finished) this.current = 0;
    this.finished = false;
    this.board.showFrame(this.documents[this.current]);
    this.emit();
    if (!await this.wait(this.hold * .6, live)) return;
    while (live()) {
      const step = this.current;
      if (!await this.playTimeline(step, 0, undefined, live)) return;
      if (step >= last) break;
      const next = this.documents[step + 1];
      const transition = buildTransition(this.timeline(step)!.endState(), next, { ratio: this.ratio(next), speed: this.options.speed });
      if (!await this.animate(transition.duration, time => this.board.showFrame(transition.frameAt(time)), live)) return;
      this.current = step + 1;
      this.beat = undefined;
      this.board.showFrame(next);
      this.emit();
      if (!await this.wait(this.hold, live)) return;
    }
    this.finished = true;
    this.finish(run);
  }

  /** Plays one step's arrows (or one beat of it), then shows the step as drawn again. */
  /**
   * Plays one step's arrows (or one beat). With `fromPrevious`, the board first glides from
   * where the previous step ended, as it does when the whole sequence plays.
   */
  async playStep(step: number, beat?: number, options: { fromPrevious?: boolean } = {}): Promise<void> {
    const run = this.start();
    try { await this.playOne(run, step, beat, options.fromPrevious ?? false); }
    catch (error) { console.error(error); this.finish(run); }
  }

  private async playOne(run: number, step: number, beat: number | undefined, fromPrevious: boolean): Promise<void> {
    const live = (): boolean => this.run === run;
    this.current = this.clampStep(step);
    const timeline = this.timeline(this.current);
    if (!timeline) return this.finish(run);
    if (fromPrevious && beat === undefined && this.current > 0) {
      const ending = this.timeline(this.current - 1)!.endState();
      const document = this.documents[this.current];
      const transition = buildTransition(ending, document, { ratio: this.ratio(document), speed: this.options.speed });
      if (transition.duration > 0) {
        this.board.showFrame(ending);
        this.emit();
        if (!await this.wait(350, live)) return;
        if (!await this.animate(transition.duration, time => this.board.showFrame(transition.frameAt(time)), live)) return;
      }
    }
    const range = beat === undefined ? undefined : timeline.beats.find(item => item.beat === beat);
    const from = range?.start ?? 0;
    this.board.showFrame(timeline.frameAt(from));
    this.emit();
    if (!await this.wait(range ? 250 : this.hold * .5, live)) return;
    if (!await this.playTimeline(this.current, from, range?.end, live)) return;
    if (!await this.wait(900, live)) return;
    this.board.showFrame(this.documents[this.current]);
    this.finish(run);
  }

  /** Stops where it is. */
  stop(): void {
    if (!this.playing) return;
    this.run += 1;
    this.playing = false;
    this.beat = undefined;
    this.emit();
  }

  /** Stops and draws the board's own document again. */
  destroy(): void {
    this.stop();
    this.board.endFrame();
  }

  private finished = false;

  private get hold(): number { return (this.options.hold ?? 900) / (this.options.speed ?? 1); }

  private get reducedMotion(): boolean {
    if (this.options.reducedMotion !== undefined) return this.options.reducedMotion;
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private start(): number {
    this.run += 1;
    this.playing = true;
    this.emit();
    return this.run;
  }

  private finish(run: number): void {
    if (this.run !== run) return;
    this.playing = false;
    this.beat = undefined;
    this.emit();
  }

  private async playTimeline(step: number, from: number, to: number | undefined, live: () => boolean): Promise<boolean> {
    const timeline = this.timeline(step)!;
    const end = to ?? timeline.duration;
    if (this.reducedMotion) {
      this.board.showFrame(timeline.frameAt(end));
      return this.wait(this.hold, live);
    }
    return this.animate(end - from, time => {
      const at = from + time;
      const beat = timeline.beatAt(at);
      if (beat !== this.beat) {
        this.beat = beat;
        this.emit();
      }
      this.board.showFrame(timeline.frameAt(at));
    }, live);
  }

  private animate(duration: number, draw: (time: number) => void, live: () => boolean): Promise<boolean> {
    if (duration <= 0 || this.reducedMotion) return Promise.resolve(live());
    return new Promise(resolve => {
      const begin = performance.now();
      const frame = (now: number): void => {
        if (!live()) return resolve(false);
        const time = Math.min(duration, now - begin);
        try { draw(time); }
        catch (error) { console.error(error); return resolve(live()); }
        if (time < duration) requestAnimationFrame(frame);
        else resolve(true);
      };
      requestAnimationFrame(frame);
    });
  }

  private wait(ms: number, live: () => boolean): Promise<boolean> {
    return new Promise(resolve => setTimeout(() => resolve(live()), ms));
  }

  private ratio(document: BoardDocument): number {
    try { return this.board.registry.getSurface(document.surface.type).ratio; }
    catch { return 1; }
  }

  private clampStep(step: number): number { return Math.max(0, Math.min(step, this.documents.length - 1)); }

  private emit(): void {
    this.dispatchEvent(new CustomEvent<StepPlayerState>('statechange', { detail: this.state }));
  }
}
