import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// إعداد الاختبارات لحاله، عشان ما نلمس vite.config.ts تبع Figma Make
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    css: { modules: { classNameStrategy: "non-scoped" } },
  },
});
