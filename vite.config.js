import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const apiTarget = process.env.KHETORA_API_PROXY || "http://localhost:3001";

export default defineConfig({
  plugins: [react()],
  server: {
    port: Number(process.env.PORT || 5173),
    strictPort: false,
    proxy: {
      "/api": { target: apiTarget, changeOrigin: true },
      "/health": { target: apiTarget, changeOrigin: true }
    }
  }
});
