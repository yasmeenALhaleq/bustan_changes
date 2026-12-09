import "../../test/mockSpeech";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { spoken } from "../../test/mockSpeech";
import { ListenChoose } from "./ListenChoose";

afterEach(() => {
  spoken.length = 0;
});

const rounds = [
  { target: "red" as const, choices: ["blue" as const, "red" as const, "green" as const] },
  { target: "green" as const, choices: ["green" as const, "yellow" as const] },
];

async function tap(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
}

describe("ListenChoose", () => {
  it("بيبدأ بالمقدمة والكلمة، والجواب الصح بيفرّح الرفيق وبينقل للسؤال الجاي", async () => {
    await act(async () => {
      render(<ListenChoose companion="zaid" rounds={rounds} onExit={vi.fn()} onComplete={vi.fn()} />);
    });
    expect(spoken).toEqual(["choose-intro", "word-red"]);
    await tap("Red");
    expect(spoken).toContain("correct-red");
    expect(screen.getByLabelText("سؤال 2 من 2")).toBeInTheDocument();
    expect(spoken.at(-1)).toBe("word-green");
  });

  it("الغلط الأول تلميح، والتاني بيضوّي الجواب الصح بدون أحمر", async () => {
    await act(async () => {
      render(<ListenChoose companion="nor" rounds={rounds} onExit={vi.fn()} onComplete={vi.fn()} />);
    });
    await tap("Blue");
    expect(spoken.slice(-2)).toEqual(["hint", "word-red"]);
    expect(screen.getByRole("button", { name: "Blue" })).toHaveAttribute("data-state", "tried");

    await tap("Green");
    expect(spoken.at(-1)).toBe("reveal-red");
    expect(screen.getByRole("button", { name: "Red" })).toHaveAttribute("data-state", "hint");
  });

  it("بعد آخر سؤال بيخلص الدرس", async () => {
    const onComplete = vi.fn();
    await act(async () => {
      render(<ListenChoose companion="zaid" rounds={rounds} onExit={vi.fn()} onComplete={onComplete} />);
    });
    await tap("Red");
    await tap("Green");
    expect(onComplete).toHaveBeenCalledOnce();
  });
});
