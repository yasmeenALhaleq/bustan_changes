/**
 * التقدّم بالدروس: أي درس خلص، وأي واحد مفتوح أو مسكّر.
 * الحفظ نفسه بـ family.ts (لكل طفل لحاله).
 */
import { LESSONS, type LessonId } from "../content/unit1";

export type Progress = { completed: LessonId[]; stickers: number };

export function completeLesson<P extends Progress>(p: P, id: LessonId): P {
  if (p.completed.includes(id)) return p;
  return { ...p, completed: [...p.completed, id], stickers: p.stickers + 1 };
}

export type LessonState = "done" | "open" | "locked";

/** الدرس مفتوح إذا اللي قبله خالص */
export function lessonStates(p: Progress): Record<LessonId, LessonState> {
  const out = {} as Record<LessonId, LessonState>;
  LESSONS.forEach((l, i) => {
    if (p.completed.includes(l.id)) out[l.id] = "done";
    else if (i === 0 || p.completed.includes(LESSONS[i - 1].id)) out[l.id] = "open";
    else out[l.id] = "locked";
  });
  return out;
}
