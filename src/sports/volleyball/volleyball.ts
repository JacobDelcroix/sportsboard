import { connector, type EndpointInput, type ElementInput } from '../../core/index.js';

export const Volleyball = {
  surfaces: { halfCourt: 'volleyball.halfcourt', fullCourt: 'volleyball.fullcourt' },
  elements: {
    attacker: 'volleyball.attacker',
    defender: 'volleyball.defender',
    coach: 'volleyball.coach',
    ball: 'volleyball.ball',
    cone: 'volleyball.cone'
  },
  run: (from: EndpointInput, to: EndpointInput): ElementInput => connector(from, to, { color: '#2563eb', line: 'solid' }, 'run'),
  /** Serve: the ball flies from behind the end line, like a shot. */
  serve: (from: EndpointInput, to: EndpointInput): ElementInput => connector(from, to, { color: '#7c3aed', line: 'dashed' }, 'serve', 'shot'),
  pass: (from: EndpointInput, to: EndpointInput): ElementInput => connector(from, to, { color: '#111827', line: 'dashed' }, 'pass'),
  /** Set: the ball goes to the hitter; the setter stays where they are. */
  set: (from: EndpointInput, to: EndpointInput): ElementInput => connector(from, to, { color: '#0f172a', line: 'wavy' }, 'set', 'pass'),
  spike: (from: EndpointInput, to: EndpointInput): ElementInput => connector(from, to, { color: '#dc2626', line: 'shot', width: 4 }, 'spike', 'shot'),
  /** Block: the blocker moves along the net to the end of the arrow. */
  block: (from: EndpointInput, to: EndpointInput): ElementInput => connector(from, to, { color: '#111827', line: 'screen', width: 5 }, 'block', 'screen')
} as const;