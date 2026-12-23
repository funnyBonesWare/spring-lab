import type { Spring } from "./spring";

export type Piece = "card" | "sheet" | "toggle";

export interface Settings extends Spring {
  piece: Piece;
}

export const LIMITS = {
  stiffness: { min: 20, max: 600, step: 1 },
  damping: { min: 2, max: 60, step: 0.01 },
  mass: { min: 0.5, max: 5, step: 0.1 },
} as const;

export const PRESETS: { name: string; spring: Spring }[] = [
  { name: "Gentle", spring: { stiffness: 120, damping: 14, mass: 1 } },
  { name: "Snappy", spring: { stiffness: 400, damping: 30, mass: 1 } },
  { name: "Bouncy", spring: { stiffness: 300, damping: 10, mass: 1 } },
  { name: "Heavy", spring: { stiffness: 180, damping: 20, mass: 3 } },
  { name: "No bounce", spring: { stiffness: 200, damping: 28.28, mass: 1 } },
];

export const DEFAULTS: Settings = { ...PRESETS[2]!.spring, piece: "card" };

const PIECES: Piece[] = ["card", "sheet", "toggle"];

export function clamp(key: keyof typeof LIMITS, value: number): number {
  const { min, max } = LIMITS[key];
  return Number(Math.min(max, Math.max(min, value)).toFixed(2));
}

export function parseHash(hash: string): Settings {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const read = (name: string, key: keyof typeof LIMITS) => {
    const raw = params.get(name);
    const value = raw === null || raw.trim() === "" ? NaN : Number(raw);
    return Number.isFinite(value) ? clamp(key, value) : DEFAULTS[key];
  };
  const piece = params.get("p") as Piece;
  return {
    stiffness: read("k", "stiffness"),
    damping: read("c", "damping"),
    mass: read("m", "mass"),
    piece: PIECES.includes(piece) ? piece : DEFAULTS.piece,
  };
}

export function formatHash({ stiffness, damping, mass, piece }: Settings): string {
  return `#k=${stiffness}&c=${damping}&m=${mass}&p=${piece}`;
}
