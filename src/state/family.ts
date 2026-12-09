/**
 * بيانات العيلة على الجهاز: الأطفال (حتى ٣)، وتقدّم كل طفل، ووقت اللعب، وإعدادات الأهل.
 *
 * هلّق كله بـ localStorage. لما نربط السيرفر (Supabase، PORTFOLIO-PLAN 3.2) بيصير هاد
 * نسخة محلية بترفع أحداثها، بس شكل البيانات والدوال بيضلوا نفسهم للشاشات.
 */
import type { CharacterName } from "../components/Character/Character";
import type { LessonId } from "../content/unit1";
import { type Progress, completeLesson } from "./progress";

const KEY = "bustan.family.v2";
const OLD_KEY = "bustan.progress.v1";

export const MAX_CHILDREN = 3;
export const SESSION_OPTIONS = [5, 10, 15, 20] as const;
export const DEFAULT_SESSION_MINUTES = 10;

export type AgeGroup = "kg1" | "kg2" | "g1";
export const AGE_LABEL: Record<AgeGroup, string> = { kg1: "KG1", kg2: "KG2", g1: "الصف الأول" };

export type Child = {
  id: string;
  /** اسم دلع، مش الاسم الحقيقي (B2) */
  nickname: string;
  age: AgeGroup;
  companion: CharacterName;
  /** حد الجلسة اليومي بالدقايق (B9) */
  sessionMinutes: number;
};

/** كل كلمة: كم مرة جابها صح من أول محاولة، وكم مرة غلط فيها */
export type WordStat = { firstTry: number; missed: number };

export type ChildData = Progress & {
  words: Record<string, WordStat>;
  /** ثواني اللعب لكل يوم (YYYY-MM-DD بتوقيت الجهاز) */
  usage: Record<string, number>;
};

export type Family = { children: Child[]; data: Record<string, ChildData> };

/** درس «مرحبا» محسوب خالص لحد ما تجهز رسوماته */
const START: Progress = { completed: ["hello"], stickers: 1 };

const emptyData = (): ChildData => ({ ...START, completed: [...START.completed], words: {}, usage: {} });

export function loadFamily(): Family {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Family;
  } catch {
    // التخزين مش متاح أو الملف خربان: منبدأ من جديد
  }
  return { children: [], data: {} };
}

export function saveFamily(f: Family) {
  try {
    localStorage.setItem(KEY, JSON.stringify(f));
  } catch {
    // ما في تخزين: البيانات بتضل بالذاكرة بس
  }
}

/** بيمسح كل بيانات العيلة من الجهاز (P5) */
export function clearFamily() {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(OLD_KEY);
  } catch {
    // ما في تخزين أصلًا
  }
}

function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `c${Date.now()}${Math.random().toString(36).slice(2)}`;
}

export function addChild(f: Family, input: Omit<Child, "id" | "sessionMinutes">): { family: Family; child: Child } {
  if (f.children.length >= MAX_CHILDREN) throw new Error("max children");
  const child: Child = { ...input, nickname: input.nickname.trim(), id: newId(), sessionMinutes: DEFAULT_SESSION_MINUTES };
  let data = emptyData();
  // أول طفل بياخد التقدّم القديم (قبل ما يصير في ملفات أطفال)
  if (f.children.length === 0) {
    try {
      const old = localStorage.getItem(OLD_KEY);
      if (old) data = { ...data, ...(JSON.parse(old) as Progress) };
      localStorage.removeItem(OLD_KEY);
    } catch {
      // ما في تقدّم قديم
    }
  }
  return { family: { children: [...f.children, child], data: { ...f.data, [child.id]: data } }, child };
}

export function updateChild(f: Family, id: string, patch: Partial<Omit<Child, "id">>): Family {
  return { ...f, children: f.children.map((c) => (c.id === id ? { ...c, ...patch } : c)) };
}

export function childData(f: Family, id: string): ChildData {
  return f.data[id] ?? emptyData();
}

function withData(f: Family, id: string, fn: (d: ChildData) => ChildData): Family {
  return { ...f, data: { ...f.data, [id]: fn(childData(f, id)) } };
}

export function finishLesson(f: Family, id: string, lesson: LessonId): Family {
  return withData(f, id, (d) => ({ ...d, ...completeLesson(d, lesson) }));
}

export function recordWord(f: Family, id: string, word: string, firstTry: boolean): Family {
  return withData(f, id, (d) => {
    const s = d.words[word] ?? { firstTry: 0, missed: 0 };
    const next = firstTry ? { ...s, firstTry: s.firstTry + 1 } : { ...s, missed: s.missed + 1 };
    return { ...d, words: { ...d.words, [word]: next } };
  });
}

/* ===== الوقت (B9) ===== */

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function addUsage(f: Family, id: string, seconds: number, now = new Date()): Family {
  const day = dayKey(now);
  return withData(f, id, (d) => ({ ...d, usage: { ...d.usage, [day]: (d.usage[day] ?? 0) + seconds } }));
}

/** الثواني الباقية اليوم */
export function remainingSeconds(f: Family, child: Child, now = new Date()): number {
  const used = childData(f, child.id).usage[dayKey(now)] ?? 0;
  return Math.max(0, child.sessionMinutes * 60 - used);
}

/** دقايق اللعب بآخر ٧ أيام */
export function weekMinutes(d: ChildData, now = new Date()): number {
  let s = 0;
  for (let i = 0; i < 7; i++) {
    const day = new Date(now);
    day.setDate(now.getDate() - i);
    s += d.usage[dayKey(day)] ?? 0;
  }
  return Math.round(s / 60);
}

/* ===== الكلمات (B10) ===== */

/** الكلمة «انتقنت» إذا جابها صح من أول مرة أكتر ما غلط فيها */
export function wordState(s: WordStat | undefined): "mastered" | "practice" | "new" {
  if (!s) return "new";
  return s.firstTry > 0 && s.firstTry >= s.missed ? "mastered" : "practice";
}
