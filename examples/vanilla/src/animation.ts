import type { BoardDocument, BoardElement } from '@jacobdelcroix/sportsboard/core';
import { StepPlayer, type StepPlayerState } from '@jacobdelcroix/sportsboard/animation';
import '@jacobdelcroix/sportsboard/element';
import type { SportsBoardEditorElement, SportsBoardViewerElement } from '@jacobdelcroix/sportsboard/element';
import './style.css';

const attacker = (id: string, x: number, y: number, number: number): BoardElement => ({ id, type: 'basketball.attacker', x, y, data: { number } });
const defender = (id: string, x: number, y: number, number: number): BoardElement => ({ id, type: 'basketball.defender', x, y, data: { number } });
const ball = (holder: string): BoardElement => ({ id: 'ball', type: 'basketball.ball', x: 0, y: 0, attachment: { element: holder, anchor: { x: .94, y: .28 } } });
const style = { pass: { color: '#111827', line: 'dashed' }, run: { color: '#2563eb', line: 'solid' }, dribble: { color: '#0f172a', line: 'wavy' }, shot: { color: '#dc2626', line: 'shot', width: 4 }, screen: { color: '#111827', line: 'screen', width: 5 } };
const arrow = (id: string, movement: keyof typeof style, from: BoardElement['from'], to: BoardElement['to'], extra: Partial<BoardElement> = {}): BoardElement => ({
  id, type: 'core.connector', from, to, style: style[movement], data: { movement }, ...extra
});
const doc = (...elements: BoardElement[]): BoardDocument => ({ schema: 'sportsboard', version: 1, surface: { type: 'basketball.halfcourt' }, elements });

const cases: Record<string, BoardDocument[]> = {
  'Deux passes': [doc(
    attacker('p1', .5, .78, 1), attacker('p2', .18, .55, 2), attacker('p3', .82, .5, 3), ball('p1'),
    arrow('a', 'pass', { element: 'p1' }, { element: 'p2' }),
    arrow('b', 'pass', { element: 'p2' }, { element: 'p3' })
  )],
  'Passe et va': [doc(
    attacker('p1', .5, .78, 1), attacker('p2', .2, .55, 2), defender('d1', .5, .66, 1), ball('p1'),
    arrow('pass', 'pass', { element: 'p1' }, { element: 'p2' }),
    arrow('cut', 'run', { element: 'p1' }, { x: .52, y: .24 }, { waypoints: [{ x: .62, y: .45 }] }),
    arrow('back', 'pass', { element: 'p2' }, { x: .52, y: .24 }),
    arrow('shot', 'shot', { x: .52, y: .24 }, { x: .5, y: .1 })
  )],
  'Tir en course (2 étapes)': [
    doc(
      attacker('p1', .5, .8, 1), attacker('p2', .15, .5, 2), ball('p1'),
      arrow('pass', 'pass', { element: 'p1' }, { element: 'p2' })
    ),
    doc(
      attacker('p1', .5, .8, 1), attacker('p2', .15, .5, 2), { id: 'ball', type: 'basketball.ball', x: 0, y: 0, attachment: { element: 'p2', anchor: { x: .94, y: .28 } } },
      arrow('drive', 'dribble', { element: 'p2' }, { x: .42, y: .2 }, { waypoints: [{ x: .3, y: .3 }] }),
      arrow('shot', 'shot', { x: .42, y: .2 }, { x: .5, y: .1 })
    )
  ],
  'Pick and roll': [doc(
    attacker('p1', .5, .74, 1), attacker('p5', .3, .42, 5), defender('d1', .5, .64, 1), ball('p1'),
    arrow('screen', 'screen', { element: 'p5' }, { x: .43, y: .63 }),
    arrow('drive', 'dribble', { element: 'p1' }, { x: .72, y: .35 }, { waypoints: [{ x: .4, y: .56 }] }),
    arrow('roll', 'run', { x: .43, y: .63 }, { x: .5, y: .2 }),
    arrow('feed', 'pass', { x: .72, y: .35 }, { x: .5, y: .2 })
  )]
};

const viewer = document.querySelector<SportsBoardViewerElement>('#viewer')!;
const editor = document.querySelector<SportsBoardEditorElement>('#editor')!;
const state = document.querySelector<HTMLOutputElement>('#state')!;
const playButton = document.querySelector<HTMLButtonElement>('#play')!;
let player: StepPlayer | undefined;

const select = (name: string): void => {
  const steps = cases[name];
  player?.stop();
  viewer.data = steps[0];
  requestAnimationFrame(() => {
    const board = viewer.instance!.getBoard();
    player = new StepPlayer(board, steps);
    player.addEventListener('statechange', event => {
      const detail = (event as CustomEvent<StepPlayerState>).detail;
      state.value = `Étape ${detail.step + 1}/${steps.length}${detail.beat ? ` · Temps ${detail.beat}/${detail.beats}` : ''}`;
      playButton.textContent = detail.playing ? '⏸ Pause' : '▶ Animer';
    });
    player.show(0);
    Object.assign(window, { demo: { player, board, editor } });
  });
  editor.loadSequence({ schema: 'sportsboard-sequence', version: 1, steps: steps.map((document, index) => ({ id: `s${index + 1}`, document })) }, steps.length - 1);
};

const host = document.querySelector<HTMLDivElement>('#cases')!;
for (const name of Object.keys(cases)) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'demo-button';
  button.textContent = name;
  button.addEventListener('click', () => select(name));
  host.append(button);
}
playButton.addEventListener('click', () => void player?.toggle());
document.querySelector('#prev')!.addEventListener('click', () => player?.show(player.state.step - 1));
document.querySelector('#next')!.addEventListener('click', () => player?.show(player.state.step + 1));
document.querySelector('#replay')!.addEventListener('click', () => void player?.playStep(player.state.step));
select('Passe et va');
