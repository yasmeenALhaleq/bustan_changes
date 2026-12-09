import "../../test/mockSpeech";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../../App";
import { addChild, addUsage, saveFamily } from "../../state/family";
import { spoken } from "../../test/mockSpeech";
import { AddChild } from "./AddChild";
import { DeleteAccount } from "./DeleteAccount";
import { ParentGate } from "./ParentGate";

afterEach(() => {
  localStorage.clear();
  spoken.length = 0;
});

const press = (...words: string[]) => words.forEach((w) => fireEvent.click(screen.getByRole("button", { name: w })));

describe("بوابة الأهل", () => {
  it("بتفتح بس بالأرقام المكتوبة بالترتيب", () => {
    const onPass = vi.fn();
    render(<ParentGate code={[7, 2, 9]} onPass={onPass} onCancel={vi.fn()} />);
    expect(screen.getByText(/سبعة، اتنين، تسعة/)).toBeInTheDocument();
    press("سبعة", "اتنين", "تسعة");
    expect(onPass).toHaveBeenCalledOnce();
  });

  it("الغلط ما بيفتح وبيرجّع العدّ من الأول", () => {
    const onPass = vi.fn();
    render(<ParentGate code={[7, 2, 9]} onPass={onPass} onCancel={vi.fn()} />);
    press("سبعة", "اتنين", "واحد");
    expect(onPass).not.toHaveBeenCalled();
    expect(screen.getByText(/مش هيك/)).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "0 من 3" })).toBeInTheDocument();
  });
});

describe("إضافة طفل", () => {
  it("ما بيحفظ بدون اسم دلع، وبيحكي شو الناقص", () => {
    const onSave = vi.fn();
    render(<AddChild first onSave={onSave} />);
    fireEvent.click(screen.getByRole("button", { name: "احفظ وابدأ" }));
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByText("اكتب اسم دلع للطفل.")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("اسم الدلع"), { target: { value: " سوسو " } });
    fireEvent.click(screen.getByRole("radio", { name: "نور" }));
    fireEvent.click(screen.getByRole("button", { name: "احفظ وابدأ" }));
    expect(onSave).toHaveBeenCalledWith({ nickname: "سوسو", age: "kg2", companion: "nor" });
  });
});

describe("حذف البيانات", () => {
  it("الزر مسكّر لحد ما تكتب «احذف»", () => {
    const onDelete = vi.fn();
    render(<DeleteAccount onDelete={onDelete} onClose={vi.fn()} />);
    const del = screen.getByRole("button", { name: "احذف كل البيانات" });
    expect(del).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/للتأكيد/), { target: { value: "احذف" } });
    expect(del).toBeEnabled();
    fireEvent.click(del);
    expect(onDelete).toHaveBeenCalledOnce();
  });
});

describe("التطبيق", () => {
  it("أول مرة: الأهل بيضيفوا طفل، وبعدها «مين بيلعب؟»", async () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "أهلًا بالأهل! ضيفوا أول طفل" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("اسم الدلع"), { target: { value: "سوسو" } });
    fireEvent.click(screen.getByRole("button", { name: "احفظ وابدأ" }));
    expect(screen.getByRole("heading", { name: "مين بيلعب؟" })).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /سوسو/ }));
    });
    expect(screen.getByRole("button", { name: "يلا نبدأ" })).toBeInTheDocument();
  });

  it("إذا خلص وقت اليوم، الرفيق بيودّع بدل ما يفتح البستان", async () => {
    const { family, child } = addChild({ children: [], data: {} }, { nickname: "سوسو", age: "kg1", companion: "zaid" });
    saveFamily(addUsage(family, child.id, child.sessionMinutes * 60));
    render(<App />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /سوسو/ }));
    });
    expect(screen.getByRole("heading", { name: "خلص وقت اليوم" })).toBeInTheDocument();
    expect(spoken).toContain("time-up");
    fireEvent.click(screen.getByRole("button", { name: "باي باي" }));
    expect(screen.getByRole("heading", { name: "مين بيلعب؟" })).toBeInTheDocument();
  });
});
