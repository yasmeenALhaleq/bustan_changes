import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Character } from "./Character";

describe("Character", () => {
  it("زيد فيه وجه عادي وفرح وتفكير، والحالة بتنحط على الإطار", () => {
    render(<Character name="zaid" mood="happy" talking />);
    const zaid = screen.getByRole("img", { name: "زيد الأرنب" });
    expect(zaid).toHaveAttribute("data-mood", "happy");
    expect(zaid).toHaveAttribute("data-talking", "true");
    for (const part of ["eyes", "mouth", "happy-eyes", "happy-mouth", "happy-cheeks", "think-eyes", "think-mouth", "think-paw"]) {
      expect(zaid.querySelector(`[data-part="${part}"]`)).not.toBeNull();
    }
  });

  it("نور بتنرسم بطبقاتها", () => {
    render(<Character name="nor" />);
    const nor = screen.getByRole("img", { name: "نور الغزال" });
    expect(nor).toHaveAttribute("data-character", "nor");
    for (const part of ["body", "head", "left-ear", "right-ear", "tail", "left-eye", "right-eye", "happy-mouth", "think-eyes", "think-hoof"]) {
      expect(nor.querySelector(`[data-part="${part}"]`)).not.toBeNull();
    }
  });
});
