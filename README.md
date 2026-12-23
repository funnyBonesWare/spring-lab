# Spring Lab

Spring Lab is a small browser workbench for tuning a spring motion and copying it as CSS or JavaScript.

Live: https://spring-lab.sahilsiddiqui.xyz

## What it does

- Pulls one of three pieces (a card, a sheet or a toggle). Release speed carries into the spring.
- Sets stiffness, damping and mass with sliders or typed values, plus five presets.
- Draws position over time from 0 to 1, with settle time and overshoot as numbers. Replay moves the piece and a dot along the curve.
- Copies the motion as a CSS `transition` using `linear()`, or as a small JavaScript function with no dependencies.
- Keeps the settings in the URL hash, so a link restores them. Out-of-range values are clamped.

## How the maths works

`src/spring/spring.ts` solves m x'' + c x' + k(x - 1) = 0 exactly for under, critical and over damping. The piece, the curve and the CSS output all use this solution. The JavaScript output steps the same equation forward every millisecond, so it stays short. Settle time is the first moment after which the position stays within 0.001 of the target, capped at 10 seconds.

`src/spring/css.ts` samples the solution over the settle time and drops points that a straight line already covers within 0.002. The result is a `linear(...)` easing from 0 to 1. Presets use at most 60 stops. A spring still moving after 10 seconds is cut off there, and the page says so. CSS cannot carry throw speed, so the CSS output always starts from rest. The JavaScript output takes an initial velocity argument.

## Run locally

Needs Bun.

    bun install
    bun run dev      # then open the address Vite prints
    bun run test     # vitest
    bun run build

## File layout

- `src/routes/`: the pages and the document head
- `src/components/spring-lab/`: bench, controls, curve and code strip
- `src/spring/`: the maths, `linear()` export, JavaScript export and URL handling
- `src/styles.css`: styles

## Author

Built by [Sahil Siddiqui](https://sahilsiddiqui.xyz/), senior frontend developer.
