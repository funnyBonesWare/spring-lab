/** Plain HTML for server failures, where the app and its stylesheet may not be available. */
export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>This page didn't load</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      body { font: 16px/1.5 "Instrument Sans", system-ui, sans-serif; background: #ffb8ce; color: #2a0f1c; display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 18px; box-sizing: border-box; }
      main { max-width: 28rem; text-align: center; background: #fff; border: 2px solid #2a0f1c; border-radius: 13px; padding: 32px 24px; }
      h1 { font: 800 28px/1.1 "Bricolage Grotesque", system-ui, sans-serif; margin: 0 0 12px; }
      p { margin: 0 0 24px; }
      div { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }
      a, button { padding: 8px 14px; border-radius: 5px; font: inherit; color: inherit; cursor: pointer; text-decoration: none; border: 1.5px solid #2a0f1c; background: #fff; }
      button { background: #ffe14a; }
      a:focus-visible, button:focus-visible { outline: 3px solid #1f3dff; outline-offset: 4px; }
    </style>
  </head>
  <body>
    <main>
      <h1>This page didn't load</h1>
      <p>Something went wrong. Try again, or head back to the start.</p>
      <div>
        <button onclick="location.reload()">Try again</button>
        <a href="/">Go to Spring Lab</a>
      </div>
    </main>
  </body>
</html>`;
}
