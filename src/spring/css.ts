import { settleTime, springAt, type Spring } from "./spring";

export interface Stop {
  /** 0 to 1, share of the duration. */
  at: number;
  value: number;
}

const TOLERANCE = 0.002;

/** Drops every sample that a straight line between its neighbours already covers. */
function simplify(points: Stop[], tolerance: number): Stop[] {
  const keep = new Set([0, points.length - 1]);
  const pending: [number, number][] = [[0, points.length - 1]];
  while (pending.length) {
    const [start, end] = pending.pop()!;
    const a = points[start]!;
    const b = points[end]!;
    let worst = tolerance;
    let index = -1;
    for (let i = start + 1; i < end; i++) {
      const line = a.value + ((b.value - a.value) * (points[i]!.at - a.at)) / (b.at - a.at);
      const gap = Math.abs(points[i]!.value - line);
      if (gap > worst) {
        worst = gap;
        index = i;
      }
    }
    if (index > 0) {
      keep.add(index);
      pending.push([start, index], [index, end]);
    }
  }
  return points.filter((_, i) => keep.has(i));
}

export function linearStops(spring: Spring): { stops: Stop[]; seconds: number } {
  const seconds = settleTime(spring);
  const count = Math.max(100, Math.ceil(seconds * 250));
  const points = Array.from({ length: count + 1 }, (_, i) => ({
    at: i / count,
    value: springAt(spring, (i / count) * seconds).position,
  }));
  points[0]!.value = 0;
  points[count]!.value = 1;
  return { stops: simplify(points, TOLERANCE), seconds };
}

const trim = (n: number, digits: number) => String(Number(n.toFixed(digits)));

export function toLinear(spring: Spring): { easing: string; ms: number } {
  const { stops, seconds } = linearStops(spring);
  const parts = stops.map(({ at, value }, i) =>
    i === 0 || i === stops.length - 1 ? trim(value, 4) : `${trim(value, 4)} ${trim(at * 100, 2)}%`,
  );
  return { easing: `linear(${parts.join(", ")})`, ms: Math.round(seconds * 1000) };
}

export function toCss(spring: Spring): string {
  const { easing, ms } = toLinear(spring);
  return `.piece {\n  transition: transform ${ms}ms ${easing};\n}`;
}
