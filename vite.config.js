import { defineConfig } from "vite";

// https://vitejs.dev/config/
export default defineConfig({
  clearScreen: false,
  server: {
    port: 5173,
    strictPort: true,
    watch: {
      // 3. tell vite to ignore watching `src-tauri` and `.venv`
      ignored: ["**/src-tauri/**", "**/.venv/**", "**/target/**"],
    },
  },
});
