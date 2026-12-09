/**
 * صوت الشخصيات.
 *
 * كل جملة إلها id. إذا في ملف صوت إلها (public/audio/<character>/<id>.mp3)
 * ومذكور بـ RECORDED، بنشغّله. غير هيك، أو إذا الملف ما اشتغل، بنستعمل صوت المتصفح (Web Speech API).
 * الملفات هلّق أصوات جاهزة من Piper؛ الخطة (B6) إنها بالآخر تكون تسجيلات حقيقية بنفس الأسماء.
 */
import type { CharacterName } from "../components/Character/Character";
import voices from "./voices.json";

export type Segment = { lang: "ar" | "en"; text: string };
export type Line = { id: string; segments: Segment[] };

/**
 * الجمل اللي إلها ملف صوت، لكل شخصية لحالها.
 * القائمة بـ voices.json، وبيكتبها scripts/make-voices.py (أصوات Piper الجاهزة).
 * إذا سجّلتي صوت حقيقي لجملة، حطيه بنفس الاسم بـ public/audio/<zaid|nor>/<id>.mp3 بدل الملف القديم.
 * القائمة الكاملة بـ docs/recording-script.md.
 */
export const RECORDED: Record<CharacterName, Set<string>> = {
  zaid: new Set(voices.zaid),
  nor: new Set(voices.nor),
};

const VOICE: Record<CharacterName, { pitch: number; rate: number }> = {
  zaid: { pitch: 1.35, rate: 0.92 },
  nor: { pitch: 1.6, rate: 0.9 },
};

let current: { cancel: () => void } | null = null;

export function stopSpeaking() {
  current?.cancel();
  current = null;
}

function pickVoice(lang: Segment["lang"]): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis?.getVoices() ?? [];
  const prefix = lang === "ar" ? "ar" : "en";
  return voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
}

/** تقدير مدة الجملة لما ما في صوت، عشان التمّ يتحرك وقت معقول */
function estimateMs(text: string) {
  return Math.min(4000, 400 + text.length * 70);
}

function speakSegment(seg: Segment, who: CharacterName, signal: { cancelled: boolean }): Promise<void> {
  return new Promise((resolve) => {
    const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
    const voice = pickVoice(seg.lang);
    if (!synth || !voice) {
      // ما في صوت لهاي اللغة على الجهاز: بنحرك التمّ بس
      const t = setTimeout(resolve, estimateMs(seg.text));
      if (signal.cancelled) clearTimeout(t);
      return;
    }
    const u = new SpeechSynthesisUtterance(seg.text);
    u.voice = voice;
    u.lang = voice.lang;
    u.pitch = VOICE[who].pitch;
    u.rate = seg.lang === "en" ? VOICE[who].rate * 0.85 : VOICE[who].rate;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    synth.speak(u);
  });
}

/** بتشغّل الملف المسجّل. بترجع false إذا الملف ما اشتغل، عشان نرجع لصوت المتصفح. */
function playClip(who: CharacterName, id: string, signal: { cancelled: boolean }): Promise<boolean> {
  return new Promise((resolve) => {
    const audio = new Audio(`${import.meta.env.BASE_URL}audio/${who}/${id}.mp3`);
    audio.onended = () => resolve(true);
    audio.onerror = () => resolve(false);
    if (signal.cancelled) return resolve(true);
    void audio.play().catch(() => resolve(false));
    const prev = current;
    current = {
      cancel: () => {
        prev?.cancel();
        audio.pause();
        resolve(true);
      },
    };
  });
}

/** بتحكي الجملة، وبترجع لما تخلص (أو تنلغى) */
export async function say(who: CharacterName, line: Line): Promise<void> {
  stopSpeaking();
  const signal = { cancelled: false };
  current = {
    cancel: () => {
      signal.cancelled = true;
      window.speechSynthesis?.cancel();
    },
  };
  if (RECORDED[who].has(line.id) && (await playClip(who, line.id, signal))) return;
  for (const seg of line.segments) {
    if (signal.cancelled) return;
    await speakSegment(seg, who, signal);
  }
}
