import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

function getPort() {
  const raw = process.env.PORT;
  if (!raw) return 5173;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 5173;
}

function getBasePath() {
  const raw = process.env.BASE_PATH;
  if (!raw) return "/";
  return raw.startsWith("/") ? raw : `/${raw}`;
}

export default defineConfig(async () => ({
  base: getBasePath(),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
    },
    dedupe: ["react", "react-dom"],
  },
  root: path.resolve(import.meta.dirname),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
  },
  server: {
    port: getPort(),
    strictPort: false,
    host: true,
    allowedHosts: true,
    fs: {
      strict: true,
    },
  },
  preview: {
    port: getPort(),
    host: true,
    allowedHosts: true,
  },
}));
