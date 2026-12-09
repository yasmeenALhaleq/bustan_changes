import "../../test/mockSpeech";
import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { spoken } from "../../test/mockSpeech";
import { StickerBook } from "./StickerBook";

afterEach(() => {
  spoken.length = 0;
});

describe("StickerBook", () => {
  it("بيورجي الملصقات اللي ربحها والباقي فاضي", async () => {
    await act(async () => {
      render(<StickerBook companion="nor" stickers={3} onBack={vi.fn()} />);
    });
    expect(screen.getByLabelText("عندك ٣ من ١٠ ملصقات")).toBeInTheDocument();
    expect(document.querySelectorAll("[data-earned]")).toHaveLength(3);
    expect(spoken).toEqual(["stickers-some"]);
  });

  it("بدون ملصقات، الرفيق بيشجّع", async () => {
    await act(async () => {
      render(<StickerBook companion="zaid" stickers={0} onBack={vi.fn()} />);
    });
    expect(spoken).toEqual(["stickers-none"]);
  });
});
