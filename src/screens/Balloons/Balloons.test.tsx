import "../../test/mockSpeech";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { spoken } from "../../test/mockSpeech";
import { Balloons } from "./Balloons";

afterEach(() => {
  spoken.length = 0;
});

async function tap(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
}

describe("Balloons", () => {
  it("كل بالون بيقول لونه، وبعد ما يلمس الكل بيظهر «يلا نلعب»", async () => {
    const onDone = vi.fn();
    await act(async () => {
      render(<Balloons companion="zaid" balloons={["red", "blue"]} onExit={vi.fn()} onDone={onDone} />);
    });
    expect(spoken).toEqual(["colors-intro"]);
    expect(screen.queryByRole("button", { name: "يلا نلعب" })).toBeNull();

    await tap("Red");
    expect(spoken.at(-1)).toBe("word-red");
    expect(screen.getByLabelText("لمست 1 من 2")).toBeInTheDocument();
    // نفس البالون مرة تانية: بيعيد الكلمة وما بيزيد العداد
    await tap("Red");
    expect(screen.getByLabelText("لمست 1 من 2")).toBeInTheDocument();

    await tap("Blue");
    expect(spoken.slice(-2)).toEqual(["word-blue", "balloons-done"]);
    await tap("يلا نلعب");
    expect(onDone).toHaveBeenCalledOnce();
  });
});
