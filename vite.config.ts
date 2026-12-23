import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    // src/server.ts wraps the default server entry with an error page.
    tanstackStart({ server: { entry: "server" } }),
    nitro({ preset: "netlify" }),
    react(),
    tailwindcss(),
  ],
});
