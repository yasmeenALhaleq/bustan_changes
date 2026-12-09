import { vi } from "vitest";

/** بالاختبارات الصوت بيخلص فورًا، وبنسجّل شو انحكى */
export const spoken: string[] = [];

vi.mock("../audio/speech", () => ({
  RECORDED: { zaid: new Set(), nor: new Set() },
  stopSpeaking: vi.fn(),
  say: vi.fn(async (_who: string, line: { id: string }) => {
    spoken.push(line.id);
  }),
}));
