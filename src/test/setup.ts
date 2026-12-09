import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// بدون globals، Testing Library ما بينضّف لحاله بين الاختبارات
afterEach(() => {
  cleanup();
});
