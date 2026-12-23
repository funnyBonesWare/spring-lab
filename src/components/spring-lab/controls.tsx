import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { clamp, LIMITS, PRESETS, type Settings } from "@/spring/url";

type Key = keyof typeof LIMITS;

const FIELDS: { key: Key; label: string; hint: string; sliderStep: number }[] = [
  { key: "stiffness", label: "Stiffness", hint: "how strong", sliderStep: 1 },
  { key: "damping", label: "Damping", hint: "how calm", sliderStep: 0.5 },
  { key: "mass", label: "Mass", hint: "how heavy", sliderStep: 0.1 },
];

const ICONS: Record<string, string> = {
  Gentle: "〰",
  Snappy: "↗",
  Bouncy: "↝",
  Heavy: "↓",
  "No bounce": "→",
};

function Parameter({
  field,
  value,
  onChange,
}: {
  field: (typeof FIELDS)[number];
  value: number;
  onChange: (value: number) => void;
}) {
  const { key, label, hint, sliderStep } = field;
  const { min, max, step } = LIMITS[key];
  // Holds what is being typed; null shows the live value.
  const [draft, setDraft] = useState<string | null>(null);

  function commit(input: HTMLInputElement) {
    if (draft === null) return;
    const typed = draft.trim() === "" ? NaN : Number(draft);
    const next = Number.isFinite(typed) ? clamp(key, typed) : value;
    onChange(next);
    // React leaves "1e2" in place because it equals 100, so tidy the text here.
    input.value = String(next);
    setDraft(null);
  }

  return (
    <div className="parameter">
      <div className="parameter-heading">
        <label htmlFor={`${key}-value`}>
          {label} <span>{hint}</span>
        </label>
        <input
          id={`${key}-value`}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          value={draft ?? value}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={(event) => commit(event.currentTarget)}
          onKeyDown={(event) => {
            if (event.key === "Enter") commit(event.currentTarget);
          }}
        />
      </div>
      <input
        className="slider"
        type="range"
        aria-label={`${label} slider`}
        aria-valuetext={String(value)}
        min={min}
        max={max}
        step={sliderStep}
        value={value}
        onChange={(event) => {
          setDraft(null);
          onChange(clamp(key, Number(event.target.value)));
        }}
      />
      <div className="range-labels" aria-hidden="true">
        <span>{min}</span>
        <span>{max}</span>
      </div>
    </div>
  );
}

export function Controls({
  settings,
  onChange,
}: {
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
}) {
  return (
    <>
      <section className="preset-section">
        <div className="section-heading">
          <h2>Pick a personality</h2>
        </div>
        <div className="preset-buttons">
          {PRESETS.map(({ name, spring }) => {
            const selected = FIELDS.every(({ key }) => settings[key] === spring[key]);
            return (
              <button
                type="button"
                key={name}
                aria-pressed={selected}
                className={selected ? "selected" : ""}
                onClick={() => onChange(spring)}
              >
                <span aria-hidden="true">{ICONS[name]}</span>
                {name}
              </button>
            );
          })}
        </div>
      </section>
      <section>
        <div className="section-heading">
          <h2>Make it your own</h2>
          <SlidersHorizontal size={17} aria-hidden="true" />
        </div>
        {FIELDS.map((field) => (
          <Parameter
            key={field.key}
            field={field}
            value={settings[field.key]}
            onChange={(value) => onChange({ [field.key]: value })}
          />
        ))}
      </section>
    </>
  );
}
