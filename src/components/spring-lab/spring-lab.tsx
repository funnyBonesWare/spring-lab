import { useCallback, useState } from "react";
import { CodeStrip } from "./code-strip";
import { Controls } from "./controls";
import { Curve } from "./curve";
import { useSettings } from "./use-settings";
import { Workbench, type Replay } from "./workbench";

export function SpringLab() {
  const [settings, update] = useSettings();
  const [replay, setReplay] = useState<Replay | null>(null);
  const interrupt = useCallback(() => setReplay(null), []);
  const change: typeof update = (patch) => {
    interrupt();
    update(patch);
  };

  return (
    <main className="lab">
      <header className="lab-header">
        <div className="brand">
          <svg viewBox="0 0 44 52" aria-hidden="true">
            <path d="M22 2v7c-22 0-22 8 0 8s22 8 0 8-22 8 0 8 22 8 0 8v9" />
          </svg>
          <div>
            <h1>
              Spring Lab<span className="brand-period">.</span>
            </h1>
            <p>A little physics playground.</p>
          </div>
        </div>
        <div className="header-note">
          <span className="spark-mark" aria-hidden="true">
            ✳
          </span>
          <span>
            Pull a piece, tune the spring,
            <br />
            <strong>copy the motion.</strong>
          </span>
        </div>
      </header>
      <div className="lab-layout">
        <Workbench
          settings={settings}
          replay={replay}
          onPiece={(piece) => update({ piece })}
          onInterrupt={interrupt}
        />
        <div className="controls">
          <Controls settings={settings} onChange={change} />
          <Curve
            spring={settings}
            replay={replay}
            onReplay={() =>
              setReplay((old) => ({ id: (old?.id ?? 0) + 1, start: performance.now() }))
            }
          />
        </div>
      </div>
      <CodeStrip spring={settings} />
      <footer className="lab-footer">
        <p>
          Built by <a href="https://sahilsiddiqui.xyz/">Sahil Siddiqui</a>, senior frontend
          developer
        </p>
        <a href="https://github.com/funnyBonesWare/spring-lab">Code</a>
      </footer>
    </main>
  );
}
