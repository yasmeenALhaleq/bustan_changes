import { beforeEach, describe, expect, it } from "vitest";
import {
  MAX_CHILDREN,
  addChild,
  addUsage,
  childData,
  clearFamily,
  finishLesson,
  loadFamily,
  recordWord,
  remainingSeconds,
  saveFamily,
  weekMinutes,
  wordState,
} from "./family";

const kid = { nickname: "سمسم", age: "kg2" as const, companion: "zaid" as const };

beforeEach(() => localStorage.clear());

describe("family", () => {
  it("طفل جديد بيبدأ بدرس مرحبا خالص، وبينحفظ ويرجع", () => {
    const { family, child } = addChild(loadFamily(), kid);
    expect(child.sessionMinutes).toBe(10);
    expect(childData(family, child.id)).toMatchObject({ completed: ["hello"], stickers: 1 });
    saveFamily(family);
    expect(loadFamily().children[0].nickname).toBe("سمسم");
  });

  it("أول طفل بياخد التقدّم القديم", () => {
    localStorage.setItem("bustan.progress.v1", JSON.stringify({ completed: ["hello", "colors"], stickers: 2 }));
    const { family, child } = addChild(loadFamily(), kid);
    expect(childData(family, child.id).completed).toEqual(["hello", "colors"]);
    expect(localStorage.getItem("bustan.progress.v1")).toBeNull();
  });

  it("ما بيقبل أكتر من ٣ أطفال", () => {
    let f = loadFamily();
    for (let i = 0; i < MAX_CHILDREN; i++) f = addChild(f, kid).family;
    expect(() => addChild(f, kid)).toThrow();
  });

  it("كل طفل إله تقدّمه لحاله", () => {
    const a = addChild(loadFamily(), kid);
    const b = addChild(a.family, { ...kid, nickname: "لولو" });
    const f = finishLesson(b.family, a.child.id, "colors");
    expect(childData(f, a.child.id).stickers).toBe(2);
    expect(childData(f, b.child.id).stickers).toBe(1);
  });

  it("الوقت: بينحسب لليوم، والباقي بيقل، والأسبوع بيتجمّع", () => {
    const { family, child } = addChild(loadFamily(), kid);
    const today = new Date(2026, 11, 9, 10);
    const yesterday = new Date(2026, 11, 8, 10);
    let f = addUsage(family, child.id, 240, today);
    f = addUsage(f, child.id, 600, yesterday);
    expect(remainingSeconds(f, child, today)).toBe(360);
    expect(remainingSeconds(f, child, new Date(2026, 11, 10, 9))).toBe(600);
    expect(weekMinutes(childData(f, child.id), today)).toBe(14);
  });

  it("الكلمات: صح من أول مرة = انتقنها، غلط أكتر = بدها تمرين", () => {
    const { family, child } = addChild(loadFamily(), kid);
    let f = recordWord(family, child.id, "red", true);
    f = recordWord(f, child.id, "blue", false);
    const w = childData(f, child.id).words;
    expect(wordState(w.red)).toBe("mastered");
    expect(wordState(w.blue)).toBe("practice");
    expect(wordState(w.green)).toBe("new");
  });

  it("الحذف بيمسح كل إشي من الجهاز", () => {
    saveFamily(addChild(loadFamily(), kid).family);
    clearFamily();
    expect(loadFamily().children).toHaveLength(0);
  });
});
