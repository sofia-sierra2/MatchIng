import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// `npm test`: pruebas unitarias. Las de integración necesitan Supabase local y
// corren aparte con `npm run test:integracion`.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["src/**/*.test.ts"] },
});
