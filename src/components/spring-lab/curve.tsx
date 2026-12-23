import { useEffect, useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import { MAX_SECONDS, overshoot, settleTime, springAt, type Spring } from "@/spring/spring";
import type { Replay } from "./workbench";

const LEFT = 30;
const RIGHT = 300;
const TOP = 16;
const BOTTOM = 150;

export function Curve({
  spring,
  replay,
  onReplay,
}: {
  spring: Spring;
  replay: Replay | null;
  onReplay: () => void;
}) {
  const { stiffness, damping, mass } = spring;
  const { seconds, past, points, x, y } = useMemo(() => {
    const current = { stiffness, damping, mass };
    const seconds = settleTime(current);
    const past = overshoot(current);
    const ceiling = Math.max(1.25, 1.08 + past / 100);
    const x = (t: number) => LEFT + (t / seconds) * (RIGHT - LEFT);
    const y = (value: number) => BOTTOM - (value / ceiling) * (BOTTOM - TOP);
    const count = Math.max(240, Math.ceil(seconds * 200));
    const points = Array.from({ length: count + 1 }, (_, i) => {
      const t = (i / count) * seconds;
      return `${x(t).toFixed(2)},${y(springAt(current, t).position).toFixed(2)}`;
    }).join(" ");
    return { seconds, past, points, x, y };
  }, [stiffness, damping, mass]);

  // Seconds into the replay, on the same clock as the piece. Null hides the dot.
  const [time, setTime] = useState<number | null>(null);
  useEffect(() => {
    if (!replay) {
      setTime(null);
      return;
    }
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.max(0, (now - replay.start) / 1000);
      setTime(Math.min(t, seconds));
      if (t < seconds) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [replay, seconds]);

  const settle = seconds >= MAX_SECONDS ? null : seconds.toFixed(2);
  const percent = past > 0 && past < 1 ? "under 1" : String(Math.round(past));
  const settleText = settle === null ? "over 10 seconds" : `${settle} seconds`;

  return (
    <section>
      <div className="section-heading">
        <h2>The spring, on paper</h2>
        <button type="button" className="replay" onClick={onReplay}>
          <RotateCcw size={14} aria-hidden="true" />
          Replay
        </button>
      </div>
      <div className="chart-caption">
        <span>Position over time</span>
        <span>
          <i />
          target
        </span>
      </div>
      <svg
        className="curve"
        viewBox="0 0 320 172"
        role="img"
        aria-label={`Position from 0 to 1. Settle time ${settleText}, overshoot ${percent} percent.`}
      >
        <path d={`M${LEFT} ${TOP}V${BOTTOM}H${RIGHT}`} className="chart-grid" />
        <path d={`M${LEFT} ${y(1)}H${RIGHT}`} className="target-line" />
        <polyline points={points} className="curve-line" />
        {time !== null && (
          <circle
            className="curve-dot"
            r="6"
            cx={x(time)}
            cy={y(springAt(spring, time).position)}
          />
        )}
        <g className="chart-labels">
          <text x="8" y={y(1) + 4}>
            1
          </text>
          <text x="8" y={BOTTOM + 4}>
            0
          </text>
          <text x={LEFT} y="168">
            0
          </text>
          <text x={RIGHT} y="168" textAnchor="end">
            {Number(seconds.toFixed(2))} s
          </text>
        </g>
      </svg>
      <dl className="metrics">
        <div>
          <dt>Settle time</dt>
          <dd className={settle === null ? "long" : ""}>
            {settle === null ? (
              "over 10 s"
            ) : (
              <>
                {settle}
                <small>s</small>
              </>
            )}
          </dd>
        </div>
        <div>
          <dt>Overshoot</dt>
          <dd className={percent.startsWith("under") ? "long" : ""}>
            {percent}
            <small>%</small>
          </dd>
        </div>
      </dl>
    </section>
  );
}
