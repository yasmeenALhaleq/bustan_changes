import { describe, expect, it } from "vitest";
import { type ProgressEvent, deriveChild } from "./events";

const ev = (p: Partial<ProgressEvent>): ProgressEvent => ({
  id: crypto.randomUUID(),
  child_id: "k",
  kind: "word",
  ref: null,
  value: 0,
  hold_id: null,
  device_at: "2026-12-09T10:00:00Z",
  ...p,
});

describe("حالة الطفل من الأحداث", () => {
  it("نفس الحدث مرتين ما بيتحسب مرتين", () => {
    const e = ev({ kind: "lesson_done", ref: "colors" });
    const d = deriveChild([e, e, ev({ kind: "word", ref: "red", value: 1 }), ev({ kind: "word", ref: "red", value: 0 })]);
    expect(d.completed).toEqual(["hello", "colors"]);
    expect(d.stickers).toBe(2);
    expect(d.words.red).toEqual({ firstTry: 1, missed: 1 });
  });

  it("الإكمال ما بيرجع لورا: أحداث من جهازين بتندمج", () => {
    const a = [ev({ kind: "lesson_done", ref: "colors" })];
    const b = [ev({ kind: "word", ref: "blue", value: 1 })];
    expect(deriveChild([...b, ...a]).completed).toContain("colors");
  });

  it("لكل حجز: الأكبر بين وقت الجهاز ووقت الخادم", () => {
    const h = "h1";
    const d = deriveChild([
      ev({ kind: "usage", value: 100, hold_id: h }),
      ev({ kind: "usage", value: 50, hold_id: h }),
      ev({ kind: "usage_settle", value: 300, hold_id: h }),
      ev({ kind: "usage", value: 20 }),
    ]);
    expect(Object.values(d.usage)).toEqual([320]);
  });
});
