/**
 * أحداث التقدّم (PORTFOLIO-PLAN 3.2): كل إشي بيصير للطفل حدث بمعرّف فريد من الجهاز.
 * الحالة (الدروس، الملصقات، الكلمات، الوقت) بتنحسب من اتحاد الأحداث من كل الأجهزة.
 */
import { LESSONS, type LessonId } from "../content/unit1";
import { type Child, type ChildData, type Family, dayKey } from "../state/family";

export type EventKind = "lesson_done" | "word" | "usage" | "usage_settle";

export type ProgressEvent = {
  id: string;
  child_id: string;
  kind: EventKind;
  ref: string | null;
  /** word: ١ صح من أول مرة، ٠ غلط. usage: ثواني */
  value: number;
  hold_id: string | null;
  device_at: string;
  server_at?: string;
};

export function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (+c ^ (Math.random() * 16) >> (+c / 4)).toString(16));
}

export function makeEvent(child_id: string, kind: EventKind, ref: string | null, value = 0, hold_id: string | null = null): ProgressEvent {
  return { id: newId(), child_id, kind, ref, value, hold_id, device_at: new Date().toISOString() };
}

const LESSON_IDS = new Set<string>(LESSONS.map((l) => l.id));

/** حالة طفل من أحداثه. «مرحبا» محسوب خالص لحد ما تجهز رسوماته. */
export function deriveChild(events: ProgressEvent[]): ChildData {
  const seen = new Set<string>();
  const completed: LessonId[] = ["hello"];
  const words: ChildData["words"] = {};
  const usage: ChildData["usage"] = {};
  const holds = new Map<string, { day: string; reported: number; settled: number }>();

  for (const e of events) {
    if (seen.has(e.id)) continue;
    seen.add(e.id);
    if (e.kind === "lesson_done" && e.ref && LESSON_IDS.has(e.ref) && !completed.includes(e.ref as LessonId)) {
      completed.push(e.ref as LessonId);
    } else if (e.kind === "word" && e.ref) {
      const w = words[e.ref] ?? { firstTry: 0, missed: 0 };
      words[e.ref] = e.value ? { ...w, firstTry: w.firstTry + 1 } : { ...w, missed: w.missed + 1 };
    } else if (e.kind === "usage" || e.kind === "usage_settle") {
      const day = dayKey(new Date(e.server_at ?? e.device_at));
      if (!e.hold_id) {
        if (e.kind === "usage") usage[day] = (usage[day] ?? 0) + e.value;
        continue;
      }
      const h = holds.get(e.hold_id) ?? { day, reported: 0, settled: 0 };
      if (e.kind === "usage") h.reported += e.value;
      else h.settled = Math.max(h.settled, e.value);
      holds.set(e.hold_id, h);
    }
  }
  // لكل حجز: الأكبر بين اللي بلّغ عنه الجهاز واللي احتسبه الخادم
  for (const h of holds.values()) usage[h.day] = (usage[h.day] ?? 0) + Math.max(h.reported, h.settled);

  return { completed, stickers: completed.length, words, usage };
}

export type ChildRow = { id: string; nickname: string; age: Child["age"]; companion: Child["companion"]; session_minutes: number };

export const toRow = (c: Child): ChildRow => ({
  id: c.id,
  nickname: c.nickname,
  age: c.age,
  companion: c.companion,
  session_minutes: c.sessionMinutes,
});

export function deriveFamily(rows: ChildRow[], events: ProgressEvent[]): Family {
  const children: Child[] = rows.map((r) => ({ id: r.id, nickname: r.nickname, age: r.age, companion: r.companion, sessionMinutes: r.session_minutes }));
  const data: Family["data"] = {};
  for (const c of children) data[c.id] = deriveChild(events.filter((e) => e.child_id === c.id));
  return { children, data };
}

/** بيانات محلية (من «بدون حساب») كأحداث، عشان تنرفع مرة وحدة */
export function eventsFromData(childId: string, d: ChildData): ProgressEvent[] {
  const out: ProgressEvent[] = [];
  for (const l of d.completed) if (l !== "hello") out.push(makeEvent(childId, "lesson_done", l));
  for (const [w, s] of Object.entries(d.words)) {
    for (let i = 0; i < s.firstTry; i++) out.push(makeEvent(childId, "word", w, 1));
    for (let i = 0; i < s.missed; i++) out.push(makeEvent(childId, "word", w, 0));
  }
  for (const [day, sec] of Object.entries(d.usage)) {
    out.push({ ...makeEvent(childId, "usage", null, sec), device_at: new Date(`${day}T12:00:00`).toISOString() });
  }
  return out;
}
