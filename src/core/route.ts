/** Pure route geometry shared by the connector renderer and the animation timeline. */
export interface PixelPoint { x: number; y: number }

export const pointDistance = (from: PixelPoint, to: PixelPoint): number => Math.hypot(to.x - from.x, to.y - from.y);
export const interpolate = (from: PixelPoint, to: PixelPoint, progress: number): PixelPoint => ({
  x: from.x + (to.x - from.x) * progress,
  y: from.y + (to.y - from.y) * progress
});

export const pixelPoints = (points: number[]): PixelPoint[] => {
  const result: PixelPoint[] = [];
  for (let index = 0; index < points.length; index += 2) result.push({ x: points[index], y: points[index + 1] });
  return result;
};

export const resampleRoute = (points: PixelPoint[], interval = 2): PixelPoint[] => {
  if (points.length < 2) return points;
  const distances = [0];
  for (let index = 1; index < points.length; index += 1) distances[index] = distances[index - 1] + pointDistance(points[index - 1], points[index]);
  const total = distances.at(-1) ?? 0;
  if (total < .01) return [points[0], points.at(-1)!];
  const result = [points[0]];
  let segment = 1;
  for (let distance = interval; distance < total; distance += interval) {
    while (segment < distances.length - 1 && distances[segment] < distance) segment += 1;
    const fromDistance = distances[segment - 1];
    const segmentLength = distances[segment] - fromDistance;
    result.push(interpolate(points[segment - 1], points[segment], segmentLength ? (distance - fromDistance) / segmentLength : 0));
  }
  result.push(points.at(-1)!);
  return result;
};

/**
 * Rounds every direction change without the overshoot produced by a
 * Catmull-Rom spline when two handles are close together. The radius is always
 * bounded by its adjacent segments, so the route cannot loop or move back
 * behind a handle.
 */
export const smoothRoute = (route: number[], tension: number): PixelPoint[] => {
  const controls = pixelPoints(route);
  if (controls.length < 2) return controls;
  if (controls.length < 3 || tension <= 0) return resampleRoute(controls);
  const path: PixelPoint[] = [controls[0]];
  for (let index = 1; index < controls.length - 1; index += 1) {
    const previous = controls[index - 1];
    const corner = controls[index];
    const next = controls[index + 1];
    const incoming = pointDistance(previous, corner);
    const outgoing = pointDistance(corner, next);
    if (incoming < .5 || outgoing < .5) {
      path.push(corner);
      continue;
    }
    const radius = Math.min(incoming * .44, outgoing * .44, 72 * tension);
    const entry = {
      x: corner.x - (corner.x - previous.x) / incoming * radius,
      y: corner.y - (corner.y - previous.y) / incoming * radius
    };
    const exit = {
      x: corner.x + (next.x - corner.x) / outgoing * radius,
      y: corner.y + (next.y - corner.y) / outgoing * radius
    };
    path.push(entry);
    const curveSteps = Math.max(4, Math.ceil((pointDistance(entry, corner) + pointDistance(corner, exit)) / 4));
    for (let step = 1; step <= curveSteps; step += 1) {
      const progress = step / curveSteps;
      const inverse = 1 - progress;
      path.push({
        x: inverse * inverse * entry.x + 2 * inverse * progress * corner.x + progress * progress * exit.x,
        y: inverse * inverse * entry.y + 2 * inverse * progress * corner.y + progress * progress * exit.y
      });
    }
  }
  path.push(controls.at(-1)!);
  return resampleRoute(path);
};


/** Cumulative distances along a polyline. */
export const routeDistances = (points: PixelPoint[]): number[] => {
  const distances = [0];
  for (let index = 1; index < points.length; index += 1) distances[index] = distances[index - 1] + pointDistance(points[index - 1], points[index]);
  return distances;
};

/** Point at a fraction (0–1) of a polyline's length. */
export const pointAlong = (points: PixelPoint[], progress: number, distances = routeDistances(points)): PixelPoint => {
  if (!points.length) return { x: 0, y: 0 };
  const total = distances.at(-1) ?? 0;
  if (total <= 0 || points.length < 2) return points[0];
  const target = Math.max(0, Math.min(1, progress)) * total;
  let index = 1;
  while (index < distances.length - 1 && distances[index] < target) index += 1;
  const from = distances[index - 1];
  const length = distances[index] - from;
  return interpolate(points[index - 1], points[index], length ? (target - from) / length : 0);
};

/**
 * Index range left once the first `progress` (0–1) of the route is consumed.
 * Returns the first index to keep and the exact point where the route now starts.
 */
export const trimRoute = (points: PixelPoint[], progress: number): { index: number; start: PixelPoint } => {
  const distances = routeDistances(points);
  const total = distances.at(-1) ?? 0;
  const target = Math.max(0, Math.min(1, progress)) * total;
  let index = 0;
  while (index < distances.length - 1 && distances[index] <= target) index += 1;
  return { index, start: pointAlong(points, progress, distances) };
};
