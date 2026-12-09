import { createClient } from "@supabase/supabase-js";
import { SUPABASE_PUBLISHABLE_KEY as key, SUPABASE_URL as url } from "./config";

/** null إذا ما في إعدادات (أو بالاختبارات): التطبيق بيشتغل على الجهاز بس */
export const supabase = url && key && import.meta.env.MODE !== "test" ? createClient(url, key) : null;

/** الأهل اختاروا «جرّبي بدون حساب»: كل إشي على الجهاز */
const MODE_KEY = "bustan.mode";
export function isLocalMode(): boolean {
  try {
    return !supabase || localStorage.getItem(MODE_KEY) === "local";
  } catch {
    return true;
  }
}
export function setLocalMode(on: boolean) {
  try {
    if (on) localStorage.setItem(MODE_KEY, "local");
    else localStorage.removeItem(MODE_KEY);
  } catch {
    // ما في تخزين
  }
}

/** الأهل كانوا «بدون حساب» وعملوا حساب: أول مزامنة بترفع اللي على الجهاز */
const MIGRATE_KEY = "bustan.migrate";
export function markMigrate() {
  try {
    localStorage.setItem(MIGRATE_KEY, "1");
  } catch {
    // ما في تخزين
  }
}
export function takeMigrate(): boolean {
  try {
    const on = localStorage.getItem(MIGRATE_KEY) === "1";
    localStorage.removeItem(MIGRATE_KEY);
    return on;
  } catch {
    return false;
  }
}
