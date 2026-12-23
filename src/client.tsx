import { StrictMode, startTransition } from "react";
import { hydrateRoot } from "react-dom/client";
import { StartClient } from "@tanstack/react-start/client";

// Netlify adds an HTML comment (and line breaks) to <head>. React didn't render those,
// so it would report a mismatch (error #418) and re-render the whole page.
for (const node of Array.from(document.head.childNodes)) {
  if (node.nodeType !== Node.ELEMENT_NODE) node.remove();
}

startTransition(() => {
  hydrateRoot(
    document,
    <StrictMode>
      <StartClient />
    </StrictMode>,
  );
});
