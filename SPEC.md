# Spring Lab

A workbench for spring motion. Grab a real interface piece, pull it, let go, and feel the spring.
Adjust three controls until it feels right, then copy it as plain CSS or JavaScript.

**Why open it:** the piece hangs from a drawn coil that stretches as you pull it. The motion you
feel, the curve you see and the code you copy all come from the same equation.

## What it does

1. **Three pieces**, one at a time: _Card_ (drag anywhere, springs back to its anchor), _Sheet_
   (drag up or down, settles open or closed), _Toggle_ (drag or click the thumb, settles on or off).
   Release speed carries into the spring. Grabbing mid-flight stops it where it is.
2. **Three controls**: stiffness 20 to 600, damping 2 to 60, mass 0.5 to 5. Sliders with typed values.
3. **Five starting points**: Gentle 120/14/1, Snappy 400/30/1, Bouncy 300/10/1, Heavy 180/20/3,
   No bounce 200/28.28/1. Moving a control deselects the preset.
4. **Curve**: position over time from 0 to 1, target line, settle time and overshoot as numbers.
   A dot runs along it on "Replay", which also moves the piece.
5. **Copy**: CSS (`transition` with a `linear()` easing and duration) or JS (a small dependency-free
   function). One line notes that CSS cannot carry throw speed. Copy button confirms in place.
6. Settings live in the URL hash (`#k=300&c=10&m=1&p=card`), so a link restores them. Bad values
   are clamped or ignored.

## Maths (`src/spring/`, pure, no React)

- `spring.ts`: exact solution of m x'' + c x' + k(x - 1) = 0 for under, critical and over damping,
  with initial position and velocity. Returns position and velocity at time t. `settleTime`: first
  time after which |x - 1| stays under 0.001, capped at 10 s. Past the cap the CSS jumps to 1, and the page says so. `overshoot`: percent past the target.
- `css.ts`: samples the solution over the settle time, drops points a straight line covers within
  0.002, and outputs `linear(...)` starting at 0, ending at 1. Presets need at most 60
  stops; very loose springs need more.
- `js.ts`: the copyable JavaScript function.
- `url.ts`: presets, limits, parse and format the hash. Tests beside each file (vitest).
- UI animates with requestAnimationFrame from `spring.ts`, using elapsed time, never frame counts.

## Look

A toy-shop physics bench: flat, bold, tactile. One screen, bench first.

- Field `#FFB8CE`, ink `#2A0F1C`, piece `#1F3DFF`, paper `#FFFFFF`, spark `#FFE14A`. Flat colour only:
  no gradients, glow, glass, blurred shadows or dark mode.
- Type: Bricolage Grotesque (700, 800) for headings and big numbers, Instrument Sans for text,
  JetBrains Mono for code only.
- Signature: the coil, an ink SVG line from anchor to piece. Stiffer means thicker wire, more mass
  means a larger piece weight mark, stretch opens the turns. Everything else stays quiet.
- Desktop: bench about two thirds left, controls and curve right, code strip below.
  Phone: bench, presets, controls, curve, code. The bench must not trap page scrolling outside the piece.

## Acceptance checks

1. Tests pass: positions match a fine-step numerical integration within 0.001 in all three damping
   cases; `linear()` output starts at 0, ends at 1, uses at most 60 stops for presets and stays within 0.01 of the curve.
2. Keyboard only: pick a piece, change every control, trigger the motion (Replay, and Enter/Space on
   the piece), copy the code. Focus is always visible.
3. No sideways scrolling at 360px except inside the code block; drag works by touch.
4. Opening `#k=99999&c=abc&m=1&p=nope` shows a working page with safe values.
5. With `prefers-reduced-motion: reduce`, nothing moves by itself; pieces jump to the target and the
   curve still draws. An explicit Replay may animate only the dot.

## Out of scope

Accounts, backend, analytics, saved libraries, spring chains, framework-specific exports, sound.
