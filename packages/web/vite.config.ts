import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Host-agnostic production build: a relative base keeps the bundle
// portable across any static host and path (no hosting target in v1).
export default defineConfig({
  base: "./",
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
  },
});
