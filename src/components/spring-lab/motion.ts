/** Pure drag and release logic. Positions are CSS px, speeds px per second. */
import { springAt, type Spring } from "@/spring/spring";

export interface Point {
  x: number;
  y: number;
}

export interface Sample extends Point {
  /** Milliseconds. */
  t: number;
}

export interface Flight {
  spring: Spring;
  from: Point;
  velocity: Point;
  target: Point;
  /** performance.now() at launch. */
  start: number;
}

const WINDOW_MS = 80;
const MAX_SPEED = 4000;
/** How far ahead the release speed counts when picking an end. */
const THROW_SECONDS = 0.2;

export const clampBetween = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** Speed over the last ~80 ms of pointer samples. A held pointer gives zero. */
export function releaseVelocity(samples: Sample[], now: number): Point {
  const recent = samples.filter((sample) => now - sample.t <= WINDOW_MS);
  const first = recent[0];
  const last = recent[recent.length - 1];
  if (!first || !last || last.t - first.t < 1) return { x: 0, y: 0 };
  const seconds = (last.t - first.t) / 1000;
  const speed = (delta: number) => clampBetween(delta / seconds, -MAX_SPEED, MAX_SPEED);
  return { x: speed(last.x - first.x), y: speed(last.y - first.y) };
}

/**
 * Slows a throw that would carry the piece off the bench. A spring thrown at v
 * swings about v / w0 past its target, so loose springs need a lower limit.
 */
export function limitThrow(velocity: Point, spring: Spring, reach: number): Point {
  const fastest = reach * Math.sqrt(spring.stiffness / spring.mass);
  const speed = Math.hypot(velocity.x, velocity.y);
  if (speed <= fastest) return velocity;
  return { x: (velocity.x * fastest) / speed, y: (velocity.y * fastest) / speed };
}

/** Which of two ends a throw heads for, from position plus speed, on one axis. */
export function nearerEnd(position: number, velocity: number, a: number, b: number): number {
  const heading = position + velocity * THROW_SECONDS;
  return Math.abs(heading - a) <= Math.abs(heading - b) ? a : b;
}

/**
 * springAt always aims at 1 and its equation is linear, so a start of
 * 1 + (from - target) with the speed in px/s gives the motion in px.
 */
export function flightAt(flight: Flight, seconds: number): { position: Point; velocity: Point } {
  const axis = (key: "x" | "y") =>
    springAt(
      flight.spring,
      seconds,
      1 + flight.from[key] - flight.target[key],
      flight.velocity[key],
    );
  const x = axis("x");
  const y = axis("y");
  return {
    position: { x: flight.target.x + x.position - 1, y: flight.target.y + y.position - 1 },
    velocity: { x: x.velocity, y: y.velocity },
  };
}

export function isResting(position: Point, velocity: Point, target: Point): boolean {
  return (
    Math.hypot(position.x - target.x, position.y - target.y) < 0.25 &&
    Math.hypot(velocity.x, velocity.y) < 4
  );
}

/** Coil from (0, 0) straight down to (0, length); longer means wider-spaced turns. */
export function coilPath(length: number): string {
  const turns = 11;
  const lead = Math.min(16, length / 4);
  const pitch = (length - 2 * lead) / turns;
  let path = `M 0 0 L 0 ${lead}`;
  for (let i = 0; i < turns; i++) {
    const y = lead + i * pitch;
    path += ` C 29 ${y + pitch * 0.15}, 29 ${y + pitch * 0.55}, 0 ${y + pitch * 0.65}`;
    path += ` C -29 ${y + pitch * 0.75}, -29 ${y + pitch}, 0 ${y + pitch}`;
  }
  return `${path} L 0 ${length}`;
}
