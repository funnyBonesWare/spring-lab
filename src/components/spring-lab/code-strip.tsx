import { useEffect, useMemo, useState, type KeyboardEvent } from "react";
import { Check, Code2, Copy } from "lucide-react";
import { toCss } from "@/spring/css";
import { toJs } from "@/spring/js";
import { MAX_SECONDS, settleTime, type Spring } from "@/spring/spring";

const TABS = ["CSS", "JS"] as const;
type Tab = (typeof TABS)[number];

export function CodeStrip({ spring }: { spring: Spring }) {
  const { stiffness, damping, mass } = spring;
  const [tab, setTab] = useState<Tab>("CSS");
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const code = useMemo(() => {
    const current = { stiffness, damping, mass };
    return tab === "CSS" ? toCss(current) : toJs(current);
  }, [tab, stiffness, damping, mass]);

  const cutOff = settleTime({ stiffness, damping, mass }) >= MAX_SECONDS;

  // A confirmation only holds for the code that was copied.
  useEffect(() => setStatus("idle"), [code]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  function arrows(event: KeyboardEvent<HTMLDivElement>) {
    const index = TABS.indexOf(tab);
    const next = {
      ArrowLeft: TABS[(index + TABS.length - 1) % TABS.length],
      ArrowRight: TABS[(index + 1) % TABS.length],
      Home: TABS[0],
      End: TABS[TABS.length - 1],
    }[event.key];
    if (!next) return;
    event.preventDefault();
    setTab(next);
    document.getElementById(`tab-${next}`)?.focus();
  }

  return (
    <section className="code-strip" aria-labelledby="code-heading">
      <div className="code-toolbar">
        <div className="code-title">
          <Code2 size={18} aria-hidden="true" />
          <h2 id="code-heading">Take it for a spin</h2>
        </div>
        <div className="code-actions">
          <div className="code-tabs" role="tablist" aria-label="Code language" onKeyDown={arrows}>
            {TABS.map((name) => (
              <button
                type="button"
                role="tab"
                key={name}
                id={`tab-${name}`}
                aria-selected={tab === name}
                aria-controls="code-panel"
                tabIndex={tab === name ? 0 : -1}
                onClick={() => setTab(name)}
              >
                {name}
              </button>
            ))}
          </div>
          <button type="button" className="copy-button" onClick={copy}>
            {status === "copied" ? (
              <Check size={14} aria-hidden="true" />
            ) : (
              <Copy size={14} aria-hidden="true" />
            )}
            {status === "copied" ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
      <p className={status === "failed" ? "copy-error" : "sr-only"} aria-live="polite">
        {status === "failed"
          ? "Copy failed. Select the code and copy it by hand."
          : status === "copied"
            ? `${tab} copied to clipboard.`
            : ""}
      </p>
      <div className="code-body">
        <div id="code-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
          <pre tabIndex={0} aria-label={`${tab} code`}>
            <code>{code}</code>
          </pre>
        </div>
        <p className="code-aside">
          {cutOff
            ? "This spring is still moving at 10 s, so the CSS jumps to the end there. The JS function runs until it settles."
            : "CSS cannot carry throw speed. The JS function can."}
        </p>
      </div>
    </section>
  );
}
