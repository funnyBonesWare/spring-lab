import { describe, expect, it } from "vitest";
import { springAt } from "@/spring/spring";
import { flightAt, isResting, limitThrow, nearerEnd, releaseVelocity, type Flight } from "./motion";

describe("releaseVelocity", () => {
  const samples = [
    { t: 0, x: 0, y: 0 },
    { t: 100, x: 0, y: 0 },
    { t: 140, x: 20, y: -4 },
    { t: 180, x: 40, y: -8 },
  ];

  it("uses only the last 80 ms, in px per second", () => {
    expect(releaseVelocity(samples, 180)).toEqual({ x: 500, y: -100 });
  });

  it("is zero after holding still", () => {
    expect(releaseVelocity([...samples, { t: 400, x: 40, y: -8 }], 400)).toEqual({ x: 0, y: 0 });
  });
});

describe("nearerEnd", () => {
  it("picks by position, and lets speed override it", () => {
    expect(nearerEnd(30, 0, 0, 220)).toBe(0);
    expect(nearerEnd(30, 900, 0, 220)).toBe(220);
    expect(nearerEnd(200, -900, 0, 220)).toBe(0);
  });
});

describe("flightAt", () => {
  const spring = { stiffness: 300, damping: 10, mass: 1 };
  const flight: Flight = {
    spring,
    from: { x: 0, y: 80 },
    velocity: { x: 500, y: 0 },
    target: { x: 0, y: 0 },
    start: 0,
  };

  it("starts where the piece is, at the throw speed", () => {
    expect(flightAt(flight, 0)).toEqual({ position: flight.from, velocity: flight.velocity });
  });

  it("follows the same curve as springAt from rest", () => {
    expect(flightAt(flight, 0.2).position.y).toBeCloseTo(80 * (1 - springAt(spring, 0.2).position));
  });

  it("continues without a jump when restarted mid-flight", () => {
    const middle = flightAt(flight, 0.15);
    const again = flightAt({ ...flight, from: middle.position, velocity: middle.velocity }, 0.1);
    const straight = flightAt(flight, 0.25);
    expect(again.position.x).toBeCloseTo(straight.position.x, 6);
    expect(again.position.y).toBeCloseTo(straight.position.y, 6);
  });

  it("comes to rest on the target", () => {
    const end = flightAt(flight, 5);
    expect(isResting(end.position, end.velocity, flight.target)).toBe(true);
  });
});

describe("limitThrow", () => {
  const loose = { stiffness: 60, damping: 2, mass: 3 };

  it("keeps a hard throw within reach without turning it", () => {
    const velocity = limitThrow({ x: 3000, y: 4000 }, loose, 200);
    expect(velocity.y / velocity.x).toBeCloseTo(4 / 3);
    const flight = {
      spring: loose,
      from: { x: 0, y: 0 },
      velocity,
      target: { x: 0, y: 0 },
      start: 0,
    };
    for (let t = 0; t < 5; t += 0.01) {
      const { x, y } = flightAt(flight, t).position;
      expect(Math.hypot(x, y)).toBeLessThanOrEqual(200);
    }
  });

  it("leaves a gentle throw alone", () => {
    expect(limitThrow({ x: 100, y: 0 }, loose, 200)).toEqual({ x: 100, y: 0 });
  });
});
