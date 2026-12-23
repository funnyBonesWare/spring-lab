import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import type { PointerEvent } from "react";
import { ArrowDown, ArrowUpRight, Grip, Layers, RectangleHorizontal } from "lucide-react";
import { ToggleRight } from "lucide-react";
import type { Spring } from "@/spring/spring";
import type { Piece, Settings } from "@/spring/url";
import {
  clampBetween,
  coilPath,
  flightAt,
  isResting,
  limitThrow,
  nearerEnd,
  releaseVelocity,
  type Flight,
  type Point,
  type Sample,
} from "./motion";
import { prefersReducedMotion } from "./reduced-motion";

export interface Replay {
  id: number;
  start: number;
}

/* All geometry is CSS px, x from the middle of the stage and y from its top. */
const ANCHOR_Y = 104;
/** Top centre of each piece at offset zero: where the coil hooks on. */
const HOOK_Y: Record<Piece, number> = { card: 256, sheet: 200, toggle: 261 };
const SHEET_CLOSED = 220;
const TOGGLE_END = 43;
const CARD_HALF = 108;
const CARD_HEIGHT = 151;
/** How far Replay pulls the card. Dragging can go further when there is room. */
const CARD_PULL = 80;

const PIECES = [
  { value: "card", label: "Card", Icon: RectangleHorizontal },
  { value: "sheet", label: "Sheet", Icon: Layers },
  { value: "toggle", label: "Toggle", Icon: ToggleRight },
] as const;

const HELP: Record<Piece, [string, string]> = {
  card: ["Grab the card, pull and let go.", "Keyboard: arrows pull it, Space or Enter lets go."],
  sheet: ["Drag or flick the sheet up or down.", "Keyboard: Space or Enter opens and closes it."],
  toggle: ["Drag or click the thumb.", "Keyboard: Space or Enter switches it."],
};

interface Ends {
  sheetOpen: boolean;
  toggleOn: boolean;
}

function restOf(piece: Piece, ends: Ends): Point {
  if (piece === "sheet") return { x: 0, y: ends.sheetOpen ? 0 : SHEET_CLOSED };
  if (piece === "toggle") return { x: ends.toggleOn ? TOGGLE_END : -TOGGLE_END, y: 0 };
  return { x: 0, y: 0 };
}

export function Workbench({
  settings,
  replay,
  onPiece,
  onInterrupt,
}: {
  settings: Settings;
  replay: Replay | null;
  onPiece: (piece: Piece) => void;
  onInterrupt: () => void;
}) {
  const { piece, stiffness, damping, mass } = settings;
  const [position, setPosition] = useState<Point>({ x: 0, y: 0 });
  const [ends, setEnds] = useState<Ends>({ sheetOpen: true, toggleOn: true });
  const [dragging, setDragging] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const flight = useRef<Flight | null>(null);
  const now = useRef<{ position: Point; velocity: Point }>({
    position: { x: 0, y: 0 },
    velocity: { x: 0, y: 0 },
  });
  const drag = useRef<{
    id: number;
    pointer: Point;
    origin: Point;
    samples: Sample[];
    moved: boolean;
  } | null>(null);
  const endsRef = useRef(ends);
  const spring: Spring = { stiffness, damping, mass };

  function place(next: Point, velocity: Point = { x: 0, y: 0 }) {
    now.current = { position: next, velocity };
    setPosition(next);
  }

  function stop() {
    cancelAnimationFrame(frame.current);
    flight.current = null;
  }

  function tick(time: number) {
    const current = flight.current;
    if (!current) return;
    const seconds = (time - current.start) / 1000;
    const next = flightAt(current, seconds);
    if (prefersReducedMotion() || isResting(next.position, next.velocity, current.target)) {
      flight.current = null;
      place(current.target);
      return;
    }
    place(next.position, next.velocity);
    frame.current = requestAnimationFrame(tick);
  }

  function launch(
    from: Point,
    velocity: Point,
    target: Point,
    using: Spring = spring,
    start = performance.now(),
  ) {
    stop();
    if (prefersReducedMotion()) {
      place(target);
      return;
    }
    flight.current = { spring: using, from, velocity, target, start };
    place(from, velocity);
    frame.current = requestAnimationFrame(tick);
  }

  function settleOn(next: Ends, velocity: Point = { x: 0, y: 0 }) {
    endsRef.current = next;
    setEnds(next);
    launch(now.current.position, velocity, restOf(piece, next));
  }

  function flip() {
    const current = endsRef.current;
    settleOn(
      piece === "sheet"
        ? { ...current, sheetOpen: !current.sheetOpen }
        : { ...current, toggleOn: !current.toggleOn },
    );
  }

  // A new piece starts at rest.
  useLayoutEffect(() => {
    stop();
    drag.current = null;
    setDragging(false);
    place(restOf(piece, endsRef.current));
  }, [piece]);

  // New settings mid-flight carry on from the current position and speed.
  useEffect(() => {
    const current = flight.current;
    if (current) {
      launch(now.current.position, now.current.velocity, current.target, {
        stiffness,
        damping,
        mass,
      });
    }
    // Runs on these values only; launch is rebuilt every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stiffness, damping, mass]);

  useEffect(() => {
    if (!replay) return;
    const target = restOf(piece, endsRef.current);
    const from =
      piece === "card"
        ? { x: 0, y: CARD_PULL }
        : restOf(piece, {
            sheetOpen: !endsRef.current.sheetOpen,
            toggleOn: !endsRef.current.toggleOn,
          });
    drag.current = null;
    setDragging(false);
    launch(from, { x: 0, y: 0 }, target, spring, replay.start);
    // Runs on these values only; launch is rebuilt every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replay]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  /** Drag limits, widened so a piece caught outside them does not jump. */
  function limit(next: Point, origin: Point): Point {
    const half = (stage.current?.clientWidth ?? 600) / 2;
    const height = stage.current?.clientHeight ?? 490;
    const reach = Math.max(0, half - CARD_HALF - 8);
    const [minX, maxX, minY, maxY] =
      piece === "card"
        ? [-reach, reach, -90, Math.max(CARD_PULL, height - HOOK_Y.card - CARD_HEIGHT - 14)]
        : piece === "sheet"
          ? [0, 0, -40, SHEET_CLOSED + 30]
          : [-TOGGLE_END - 14, TOGGLE_END + 14, 0, 0];
    return {
      x: clampBetween(next.x, Math.min(minX, origin.x), Math.max(maxX, origin.x)),
      y: clampBetween(next.y, Math.min(minY, origin.y), Math.max(maxY, origin.y)),
    };
  }

  function down(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || drag.current) return;
    stop();
    onInterrupt();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const origin = now.current.position;
    place(origin);
    drag.current = {
      id: event.pointerId,
      pointer: { x: event.clientX, y: event.clientY },
      origin,
      samples: [{ t: event.timeStamp, ...origin }],
      moved: false,
    };
    setDragging(true);
  }

  function follow(event: PointerEvent<HTMLButtonElement>) {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return null;
    const dx = event.clientX - current.pointer.x;
    const dy = event.clientY - current.pointer.y;
    if (Math.hypot(dx, dy) > 4) current.moved = true;
    const next = limit({ x: current.origin.x + dx, y: current.origin.y + dy }, current.origin);
    current.samples.push({ t: event.timeStamp, ...next });
    if (current.samples.length > 30) current.samples.shift();
    place(next);
    return current;
  }

  function up(event: PointerEvent<HTMLButtonElement>) {
    const current = follow(event);
    if (!current) return;
    drag.current = null;
    setDragging(false);
    const cancelled = event.type === "pointercancel";
    const velocity = cancelled ? { x: 0, y: 0 } : releaseVelocity(current.samples, event.timeStamp);
    const at = now.current.position;
    if (piece === "card") {
      const reach = Math.min(260, (stage.current?.clientWidth ?? 600) / 2 - CARD_HALF);
      launch(at, limitThrow(velocity, spring, Math.max(60, reach)), { x: 0, y: 0 });
    } else if (!current.moved && !cancelled) {
      flip();
    } else if (piece === "sheet") {
      const end = nearerEnd(at.y, velocity.y, 0, SHEET_CLOSED);
      settleOn(
        { ...endsRef.current, sheetOpen: end === 0 },
        limitThrow({ x: 0, y: velocity.y }, spring, 120),
      );
    } else {
      const end = nearerEnd(at.x, velocity.x, -TOGGLE_END, TOGGLE_END);
      settleOn(
        { ...endsRef.current, toggleOn: end === TOGGLE_END },
        limitThrow({ x: velocity.x, y: 0 }, spring, 60),
      );
    }
  }

  /** Keyboard and assistive-technology activation; pointers are handled in up(). */
  function activate(event: { detail: number }) {
    if (event.detail !== 0) return;
    onInterrupt();
    if (piece !== "card") {
      flip();
      return;
    }
    const at = now.current.position;
    const resting = !flight.current && Math.hypot(at.x, at.y) < 1;
    launch(resting ? { x: 0, y: CARD_PULL } : at, now.current.velocity, { x: 0, y: 0 });
  }

  function nudge(event: KeyboardEvent<HTMLButtonElement>) {
    const steps: Record<string, Point> = {
      ArrowLeft: { x: -20, y: 0 },
      ArrowRight: { x: 20, y: 0 },
      ArrowUp: { x: 0, y: -20 },
      ArrowDown: { x: 0, y: 20 },
    };
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    stop();
    onInterrupt();
    const at = now.current.position;
    place(limit({ x: at.x + step.x, y: at.y + step.y }, at));
  }

  const hook = { x: position.x, y: HOOK_Y[piece] + position.y };
  const length = Math.hypot(hook.x, hook.y - ANCHOR_Y);
  const angle = (Math.atan2(hook.y - ANCHOR_Y, hook.x) * 180) / Math.PI - 90;
  const move = { transform: `translate(${position.x}px, ${position.y}px)` };
  const handlers = {
    onPointerDown: down,
    onPointerMove: follow,
    onPointerUp: up,
    onPointerCancel: up,
    onClick: activate,
  };
  const weight = (
    <span className="weight" style={{ width: 22 + mass * 6, height: 22 + mass * 6 }}>
      <span className="sr-only">Mass </span>
      {Number(mass.toFixed(1))}
    </span>
  );

  return (
    <section className="bench" aria-label="Spring workbench">
      <svg className="bench-dots" aria-hidden="true">
        <defs>
          <pattern id="bench-dots" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r=".8" className="grid-dot" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#bench-dots)" />
      </svg>
      <fieldset className="piece-picker">
        <legend className="sr-only">Interface piece</legend>
        {PIECES.map(({ value, label, Icon }) => (
          <label key={value}>
            <input
              type="radio"
              name="piece"
              value={value}
              checked={piece === value}
              onChange={() => {
                onInterrupt();
                onPiece(value);
              }}
            />
            <Icon size={16} aria-hidden="true" />
            {label}
          </label>
        ))}
      </fieldset>
      <div className={`experiment experiment-${piece}`} ref={stage}>
        <svg className="spring-drawing" aria-hidden="true">
          <svg x="50%" className="centred">
            {piece === "toggle" ? (
              <rect
                x={-80}
                y={254}
                width={160}
                height={72}
                rx={36}
                className={ends.toggleOn ? "track is-on" : "track"}
              />
            ) : (
              <path
                d={
                  piece === "card"
                    ? "M -228 256 H 228"
                    : `M -228 ${HOOK_Y.sheet} H 228 M -228 ${HOOK_Y.sheet + SHEET_CLOSED} H 228`
                }
                className="rest-line"
              />
            )}
            <path
              d="M -22 76 H 22 M -19 69 L -13 76 M -7 69 L -1 76 M 5 69 L 11 76 M 17 69 L 23 76 M 0 76 V 104"
              className="anchor-line"
            />
            <circle cx="0" cy="101" r="5" className="anchor-point" />
            <g transform={`translate(0 ${ANCHOR_Y}) rotate(${angle})`}>
              <path d={coilPath(length)} className="coil" strokeWidth={2 + stiffness / 100} />
            </g>
          </svg>
        </svg>
        <span className="anchor-label">Fixed point</span>
        {piece === "card" && <span className="stage-label label-rest">rest</span>}
        {piece === "sheet" && (
          <>
            <span className="stage-label label-open">open</span>
            <span className="stage-label label-closed">closed</span>
          </>
        )}
        {piece === "card" && (
          <button
            type="button"
            className={`piece spring-card ${dragging ? "is-dragging" : ""}`}
            style={move}
            aria-label="Spring card"
            aria-describedby="bench-help"
            onKeyDown={nudge}
            {...handlers}
          >
            <span className="card-top">
              <span className="card-symbol">
                <Grip size={21} aria-hidden="true" />
              </span>
              <ArrowUpRight size={22} aria-hidden="true" />
            </span>
            <span className="card-title">Pull me.</span>
            {weight}
          </button>
        )}
        {piece === "sheet" && (
          <button
            type="button"
            className={`piece spring-sheet ${dragging ? "is-dragging" : ""}`}
            style={move}
            aria-label="Spring sheet"
            aria-expanded={ends.sheetOpen}
            aria-describedby="bench-help"
            {...handlers}
          >
            <span className="sheet-handle" />
            <span className="sheet-title">{ends.sheetOpen ? "Open" : "Closed"}</span>
            {weight}
            <span className="sheet-rule" />
            <span className="sheet-rule short" />
          </button>
        )}
        {piece === "toggle" && (
          <>
            <button
              type="button"
              role="switch"
              aria-checked={ends.toggleOn}
              aria-label="Spring toggle"
              aria-describedby="bench-help"
              className={`piece toggle-thumb ${dragging ? "is-dragging" : ""}`}
              style={move}
              {...handlers}
            >
              {weight}
            </button>
            <strong className="toggle-state" aria-hidden="true">
              {ends.toggleOn ? "On" : "Off"}
            </strong>
          </>
        )}
      </div>
      <div className="bench-note">
        <span className="pull-sticker">
          <ArrowDown size={17} aria-hidden="true" />
          PULL. RELEASE. REPEAT.
        </span>
        <p id="bench-help">
          {HELP[piece][0]}
          <br />
          {HELP[piece][1]}
        </p>
      </div>
    </section>
  );
}
