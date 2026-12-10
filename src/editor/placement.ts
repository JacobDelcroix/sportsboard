import type { BoardDocument, Point } from '../core/index.js';

/** Closer than this (in board widths) and a new element would hide the one already there. */
const CLEARANCE = .065;
const RING_STEP = .075;
const RINGS = 5;

/**
 * Where a tapped tool lands: the preferred point when it is free, else the nearest free
 * spot on rings around it, so a second player never covers the first one.
 * `ratio` is the surface's width / height, to measure distances as they look.
 */
export function findFreeSpot(document: BoardDocument, preferred: Point, ratio = 1, ignore: (type: string) => boolean = () => false): Point {
  const occupied = document.elements
    .filter(element => typeof element.x === 'number' && typeof element.y === 'number' && !element.attachment && !ignore(element.type))
    .map(element => ({ x: element.x!, y: element.y! }));
  const distance = (left: Point, right: Point): number => Math.hypot(left.x - right.x, (left.y - right.y) / ratio);
  const isFree = (point: Point): boolean => occupied.every(other => distance(point, other) >= CLEARANCE);
  const inside = (point: Point): boolean => point.x >= .06 && point.x <= .94 && point.y >= .06 && point.y <= .94;
  if (isFree(preferred)) return { ...preferred };
  for (let ring = 1; ring <= RINGS; ring += 1) {
    const radius = ring * RING_STEP;
    const count = ring * 8;
    for (let index = 0; index < count; index += 1) {
      const angle = -Math.PI / 2 + index * Math.PI * 2 / count;
      const point = { x: preferred.x + Math.cos(angle) * radius, y: preferred.y + Math.sin(angle) * radius * ratio };
      if (inside(point) && isFree(point)) return point;
    }
  }
  return { ...preferred };
}
