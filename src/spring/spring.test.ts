import { describe, expect, it, vi } from "vitest";
import { linearStops, toLinear } from "./css";
import { toJs } from "./js";
import { MAX_SECONDS, overshoot, settleTime, springAt, type Spring } from "./spring";
import { DEFAULTS, formatHash, parseHash, PRESETS } from "./url";

const CASES: [string, Spring][] = [
  ["under-damped", { stiffness: 300, damping: 10, mass: 1 }],
  ["critically damped", { stiffness: 100, damping: 20, mass: 1 }],
  ["almost critical", { stiffness: 200, damping: 28.28, mass: 1 }],
  ["over-damped", { stiffness: 60, damping: 60, mass: 1 }],
  ["heavy", { stiffness: 180, damping: 20, mass: 3 }],
];

/** Independent check: fourth-order Runge-Kutta on the equation of motion. */
function integrate(s: Spring, seconds: number, x: number, v: number) {
  const dt = 0.0005;
  const acc = (p: number, q: number) => (s.stiffness * (1 - p) - s.damping * q) / s.mass;
  for (let i = 0; i < Math.round(seconds / dt); i++) {
    const a1 = acc(x, v);
    const v2 = v + (a1 * dt) / 2;
    const a2 = acc(x + (v * dt) / 2, v2);
    const v3 = v + (a2 * dt) / 2;
    const a3 = acc(x + (v2 * dt) / 2, v3);
    const v4 = v + a3 * dt;
    const a4 = acc(x + v3 * dt, v4);
    x += (dt / 6) * (v + 2 * v2 + 2 * v3 + v4);
    v += (dt / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
  }
  return { position: x, velocity: v };
}

describe("springAt", () => {
  it.each(CASES)("matches numerical integration when %s", (_, spring) => {
    for (const [from, velocity] of [
      [0, 0],
      [0.4, 12],
      [1.5, -8],
    ] as const) {
      for (const t of [0.05, 0.2, 0.5, 1, 2]) {
        const exact = springAt(spring, t, from, velocity);
        const check = integrate(spring, t, from, velocity);
        expect(Math.abs(exact.position - check.position)).toBeLessThan(0.001);
        expect(Math.abs(exact.velocity - check.velocity)).toBeLessThan(0.01);
      }
    }
  });

  it("stays at rest after the settle time and reports overshoot", () => {
    for (const [, spring] of CASES) {
      const end = settleTime(spring);
      for (let t = end; t < end + 2; t += 0.01) {
        expect(Math.abs(springAt(spring, t).position - 1)).toBeLessThan(0.0011);
      }
      let peak = 0;
      for (let t = 0; t < 3; t += 0.001) peak = Math.max(peak, springAt(spring, t).position);
      expect(Math.max(0, (peak - 1) * 100)).toBeCloseTo(overshoot(spring), 1);
    }
  });
});

describe("linear()", () => {
  const extremes: Spring[] = [];
  for (const stiffness of [20, 600])
    for (const damping of [2, 60])
      for (const mass of [0.5, 5]) extremes.push({ stiffness, damping, mass });

  it("follows the curve within 0.01, from 0 to 1", () => {
    for (const spring of [...PRESETS.map((p) => p.spring), ...extremes]) {
      const { stops, seconds } = linearStops(spring);
      expect(stops[0]).toEqual({ at: 0, value: 0 });
      expect(stops.at(-1)).toEqual({ at: 1, value: 1 });
      let i = 0;
      // Springs cut off at the cap jump to 1 in the last sample; everything before must match.
      const end = seconds < MAX_SECONDS ? 1 : (stops.at(-2)?.at ?? 0);
      for (let p = 0; p < end; p += 0.0007) {
        while (stops[i + 1]!.at < p) i++;
        const [a, b] = [stops[i]!, stops[i + 1]!];
        const value = a.value + ((b.value - a.value) * (p - a.at)) / (b.at - a.at);
        expect(Math.abs(value - springAt(spring, p * seconds).position)).toBeLessThan(0.01);
      }
    }
  });

  it("keeps presets to 60 stops", () => {
    for (const { spring } of PRESETS) {
      expect(linearStops(spring).stops.length).toBeLessThanOrEqual(60);
      expect(toLinear(spring).easing).toMatch(/^linear\(0, .*, 1\)$/);
    }
  });
});

describe("JS export", () => {
  it("runs and lands on the target", () => {
    let now = 0;
    const queue: ((t: number) => void)[] = [];
    vi.stubGlobal("requestAnimationFrame", (f: (t: number) => void) => queue.push(f));
    vi.spyOn(performance, "now").mockImplementation(() => now);
    const source = toJs(PRESETS[2]!.spring).split("// Settles")[0];
    const run = new Function(`${source}; return spring;`)();
    const seen: number[] = [];
    run(0, 200, (x: number) => seen.push(x));
    while (queue.length && now < 10000) {
      now += 16;
      queue.shift()!(now);
    }
    expect(seen.at(-1)).toBe(200);
    expect((Math.max(...seen) / 200 - 1) * 100).toBeCloseTo(overshoot(PRESETS[2]!.spring), -1);
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
});

describe("hash", () => {
  it("survives a round trip", () => {
    const settings = { stiffness: 250, damping: 12.5, mass: 2, piece: "sheet" as const };
    expect(parseHash(formatHash(settings))).toEqual(settings);
  });

  it("clamps or ignores bad values", () => {
    expect(parseHash("#k=99999&c=abc&m=1&p=nope")).toEqual({
      stiffness: 600,
      damping: DEFAULTS.damping,
      mass: 1,
      piece: "card",
    });
    expect(parseHash("")).toEqual(DEFAULTS);
    expect(parseHash("#k=&c=-4&m=Infinity")).toEqual({ ...DEFAULTS, damping: 2 });
  });
});
