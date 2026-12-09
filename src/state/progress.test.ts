import { describe, expect, it } from "vitest";
import { completeLesson, lessonStates } from "./progress";

describe("progress", () => {
  it("الدرس بيفتح لما اللي قبله يخلص", () => {
    const p = { completed: ["hello" as const], stickers: 1 };
    expect(lessonStates(p)).toMatchObject({ hello: "done", colors: "open", animals: "locked" });
    const next = completeLesson(p, "colors");
    expect(next.stickers).toBe(2);
    expect(lessonStates(next).animals).toBe("open");
  });

  it("إكمال نفس الدرس مرتين ما بيعطي ملصق تاني", () => {
    const p = completeLesson({ completed: [], stickers: 0 }, "hello");
    expect(completeLesson(p, "hello")).toBe(p);
  });
});
