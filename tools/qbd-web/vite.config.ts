import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The Python server serves the built files under /app/.
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: { outDir: "../../qbd_core/webui", emptyOutDir: true, chunkSizeWarningLimit: 800 },
});
