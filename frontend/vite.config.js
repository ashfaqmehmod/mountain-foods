import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// WHY @tailwindcss/vite: Integrates Tailwind CSS v4 directly into Vite with
// zero PostCSS config files and instant hot-module reload.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
  },
});
