import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  reporter: "list",
  use: {
    baseURL: "http://localhost:4173",
    trace: "off",
    // اختياري: مسار متصفح مركّب مسبقًا (مثلًا ببيئة بدون تحميل متصفحات)
    launchOptions: process.env.PW_CHROMIUM
      ? { executablePath: process.env.PW_CHROMIUM }
      : {},
  },
  projects: [
    // التطبيق للتابلت أولًا
    { name: "tablet", use: { ...devices["Galaxy Tab S9"] } },
  ],
  webServer: {
    command: "pnpm run build && pnpm exec vite preview --port 4173 --strictPort --host 127.0.0.1",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
