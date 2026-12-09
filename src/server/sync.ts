/**
 * المزامنة مع Supabase. الجهاز بيحفظ الأحداث بصندوق صادر (outbox) أول،
 * وبيرفعها لما يكون في اتصال. الرفع متكرر بأمان: المعرّف مفتاح أساسي.
 */
import type { LessonId } from "../content/unit1";
import type { Child, Family } from "../state/family";
import { supabase } from "./client";
import { type ChildRow, type ProgressEvent, deriveFamily, toRow } from "./events";

const OUTBOX = "bustan.outbox.v1";

export function loadOutbox(): ProgressEvent[] {
  try {
    return JSON.parse(localStorage.getItem(OUTBOX) ?? "[]") as ProgressEvent[];
  } catch {
    return [];
  }
}

function saveOutbox(list: ProgressEvent[]) {
  try {
    localStorage.setItem(OUTBOX, JSON.stringify(list));
  } catch {
    // ما في تخزين
  }
}

export function queue(e: ProgressEvent) {
  saveOutbox([...loadOutbox(), e]);
}

export function clearOutbox() {
  try {
    localStorage.removeItem(OUTBOX);
  } catch {
    // ما في تخزين
  }
}

/** الخادم رفض لأن الحساب أو الطفل انحذف (أو الجلسة ما عادت صالحة) */
export class GoneError extends Error {}

function isGone(err: { code?: string; message?: string; status?: number } | null) {
  if (!err) return false;
  return err.status === 401 || err.code === "PGRST301" || err.code === "23503" || /deleted|JWT|not_found/i.test(err.message ?? "");
}

/** بيرفع الأطفال والأحداث المنتظرة */
export async function push(children: Child[]): Promise<void> {
  if (!supabase) return;
  if (children.length) {
    const { error } = await supabase.from("children").upsert(children.map(toRow), { onConflict: "id" });
    if (error) throw isGone(error) ? new GoneError(error.message) : error;
  }
  const out = loadOutbox();
  if (!out.length) return;
  const rows = out.map(({ server_at: _s, ...e }) => e);
  const { error } = await supabase.from("events").upsert(rows, { onConflict: "id", ignoreDuplicates: true });
  if (error) throw isGone(error) ? new GoneError(error.message) : error;
  // اللي انضاف للصندوق وقت الرفع بيضل لمرة الجاية
  const sent = new Set(out.map((e) => e.id));
  saveOutbox(loadOutbox().filter((e) => !sent.has(e.id)));
}

/** بيسحب كل شي من الخادم، وبيدمج معه الأحداث اللي لسا ما انرفعت */
export async function pull(): Promise<Family> {
  if (!supabase) throw new Error("offline");
  const [kids, evs] = await Promise.all([
    supabase.from("children").select("id, nickname, age, companion, session_minutes").order("created_at"),
    supabase.from("events").select("id, child_id, kind, ref, value, hold_id, device_at, server_at"),
  ]);
  if (kids.error) throw isGone(kids.error) ? new GoneError(kids.error.message) : kids.error;
  if (evs.error) throw isGone(evs.error) ? new GoneError(evs.error.message) : evs.error;
  return deriveFamily(kids.data as ChildRow[], [...(evs.data as ProgressEvent[]), ...loadOutbox()]);
}

export type Hold = { holdId: string; seconds: number };

/** بداية درس على الخادم (ذرّية). بترجع الحجز، أو «busy» / «time_up»، أو null إذا ما في اتصال. */
export async function startLesson(childId: string, lesson: LessonId, steal: boolean): Promise<Hold | "busy" | "time_up" | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc("start_lesson", { p_child: childId, p_lesson: lesson, p_steal: steal });
    if (error) {
      if (error.message === "busy") return "busy";
      if (error.message === "time_up") return "time_up";
      return null;
    }
    const d = data as { hold_id: string; seconds: number };
    return { holdId: d.hold_id, seconds: d.seconds };
  } catch {
    return null;
  }
}

export async function endLesson(childId: string, holdId: string) {
  if (!supabase) return;
  try {
    await supabase.rpc("end_lesson", { p_child: childId, p_hold: holdId });
  } catch {
    // بلا اتصال: الحجز بينتهي لحاله بعد المهلة
  }
}

/** حذف الحساب على الخادم (P5) */
export async function deleteAccount() {
  if (!supabase) return;
  const { error } = await supabase.rpc("delete_account");
  if (error) throw error;
  await supabase.auth.signOut({ scope: "local" });
}

export async function sendMagicLink(email: string) {
  if (!supabase) throw new Error("offline");
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin + window.location.pathname },
  });
  if (error) throw error;
}
