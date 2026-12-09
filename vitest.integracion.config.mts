import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { include: ["pruebas/**/*.test.ts"], testTimeout: 30_000, fileParallelism: false },
});
