import { MAX_SECONDS, settleTime, type Spring } from "./spring";

/** A dependency-free function that keeps throw speed, which CSS cannot. */
export function toJs(spring: Spring): string {
  const { stiffness, damping, mass } = spring;
  const seconds = settleTime(spring);
  const settles =
    seconds >= MAX_SECONDS ? `over ${MAX_SECONDS} s` : `about ${seconds.toFixed(2)} s`;
  return `// Moves from one value to another. velocity is in units per second.
function spring(from, to, onUpdate, velocity = 0) {
  const stiffness = ${stiffness}, damping = ${damping}, mass = ${mass};
  let x = from, v = velocity, last = performance.now(), frame;
  function tick(now) {
    let left = Math.min((now - last) / 1000, 0.064);
    last = now;
    while (left > 0) {
      const dt = Math.min(left, 0.001);
      v += ((stiffness * (to - x) - damping * v) / mass) * dt;
      x += v * dt;
      left -= dt;
    }
    const range = Math.abs(to - from) || 1;
    if (Math.abs(to - x) < range * 0.001 && Math.abs(v) < range * 0.01) {
      onUpdate(to);
      return;
    }
    onUpdate(x);
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}

// Settles in ${settles}
spring(0, 200, (x) => {
  document.querySelector(".piece").style.transform = \`translateX(\${x}px)\`;
});`;
}
