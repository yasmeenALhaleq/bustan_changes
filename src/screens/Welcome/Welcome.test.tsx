import "../../test/mockSpeech";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { spoken } from "../../test/mockSpeech";
import { HAPPY_MS, Welcome } from "./Welcome";

afterEach(() => {
  vi.useRealTimers();
  spoken.length = 0;
});

describe("Welcome", () => {
  it("يعرض الترحيب وزيد وزر البدء", () => {
    render(<Welcome />);
    expect(screen.getByRole("heading", { name: "أهلًا! أنا زيد" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "زيد الأرنب" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "يلا نبدأ" })).toBeInTheDocument();
  });

  it("زيد بيفرح وبيرحّب لما نضغط يلا نبدأ، وبعدها بنروح عالبستان", async () => {
    vi.useFakeTimers();
    const onStart = vi.fn();
    render(<Welcome onStart={onStart} />);
    const zaid = screen.getByRole("img", { name: "زيد الأرنب" });
    expect(zaid).toHaveAttribute("data-mood", "idle");

    fireEvent.click(screen.getByRole("button", { name: "يلا نبدأ" }));
    expect(zaid).toHaveAttribute("data-mood", "happy");
    expect(spoken).toContain("welcome");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(HAPPY_MS);
    });
    expect(zaid).toHaveAttribute("data-mood", "idle");
    expect(onStart).toHaveBeenCalledOnce();
  });

  it("لما الرفيق نور، الترحيب باسمها", () => {
    render(<Welcome companion="nor" />);
    expect(screen.getByRole("heading", { name: "أهلًا! أنا نور" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "نور الغزال" })).toBeInTheDocument();
  });
});
