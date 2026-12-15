import { defineConfig } from "vitest/config";
import { resolve } from "path";

export default defineConfig({
  resolve: {
    alias: {
      "@": resolve(__dirname, "./src"),
      "@/lib": resolve(__dirname, "./src/lib"),
      "@/components": resolve(__dirname, "./src/components"),
    },
  },
  test: {
    environment: "node",
    globals: true,
    setupFiles: ["./src/lib/test-setup.ts"],
    testTimeout: 30000,
    hookTimeout: 30000,
    pool: "threads",
    poolTimeout: 30000,
    typings: true,
    threads: true,
  },
});