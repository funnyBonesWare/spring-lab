import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULTS, formatHash, parseHash, type Settings } from "@/spring/url";

/** Browsers cap how often history may be written, so sliding is throttled. */
const WRITE_MS = 300;

/** Settings kept in the URL hash. The server and first render always use DEFAULTS. */
export function useSettings() {
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [ready, setReady] = useState(false);
  const written = useRef(0);

  useEffect(() => {
    const read = () => setSettings(parseHash(window.location.hash));
    read();
    setReady(true);
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const hash = formatHash(settings);
    const current = window.location.hash;
    if (current === hash || (!current && hash === formatHash(DEFAULTS))) return;
    const wait = Math.max(0, written.current + WRITE_MS - Date.now());
    const timer = window.setTimeout(() => {
      written.current = Date.now();
      // The native method: the router's wrapper would treat each write as a navigation.
      History.prototype.replaceState.call(window.history, window.history.state, "", hash);
    }, wait);
    return () => window.clearTimeout(timer);
  }, [settings, ready]);

  const update = useCallback(
    (patch: Partial<Settings>) => setSettings((old) => ({ ...old, ...patch })),
    [],
  );

  return [settings, update] as const;
}
