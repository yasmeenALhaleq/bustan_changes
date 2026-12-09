/**
 * الوحدة الأولى «أصدقاء البستان» (Pre-A1). المحتوى من PORTFOLIO-PLAN.md قسم 5.
 * هلأ مبني: درس الألوان (اسمع واختار). باقي الدروس بتظهر عالخريطة.
 */
import type { Line } from "../audio/speech";

export type LessonId = "hello" | "colors" | "animals" | "numbers" | "song";

export type Lesson = {
  id: LessonId;
  title: string;
  /** الدرس جاهز للعب؟ */
  playable: boolean;
};

export const LESSONS: Lesson[] = [
  { id: "hello", title: "مرحبا", playable: false },
  { id: "colors", title: "ألوان البستان", playable: true },
  { id: "animals", title: "حيوانات البستان", playable: false },
  { id: "numbers", title: "أرقام", playable: false },
  { id: "song", title: "أغنية البستان", playable: false },
];

export type ColorWord = "red" | "green" | "yellow" | "blue" | "orange";

/** لون كل كلمة، من متغيرات التصميم */
export const COLOR_SWATCH: Record<ColorWord, string> = {
  red: "var(--berry-500)",
  green: "var(--green-500)",
  yellow: "var(--yellow-500)",
  blue: "var(--blue-500)",
  orange: "var(--orange-500)",
};

const EN: Record<ColorWord, string> = {
  red: "Red",
  green: "Green",
  yellow: "Yellow",
  blue: "Blue",
  orange: "Orange",
};

export type ListenChooseRound = { target: ColorWord; choices: ColorWord[] };

/** جولات درس الألوان: كل كلمة مرة، و3 أو 4 خيارات */
export const COLOR_ROUNDS: ListenChooseRound[] = [
  { target: "red", choices: ["blue", "yellow", "green", "red"] },
  { target: "green", choices: ["green", "orange", "blue"] },
  { target: "yellow", choices: ["red", "yellow", "blue", "green"] },
  { target: "blue", choices: ["orange", "green", "blue"] },
  { target: "orange", choices: ["yellow", "orange", "red", "blue"] },
];

export const colorEn = (c: ColorWord) => EN[c];

/* ===== الجمل ===== */

const ar = (text: string) => ({ lang: "ar" as const, text });
const en = (text: string) => ({ lang: "en" as const, text });

export const LINES = {
  welcome: (name: string): Line => ({
    id: "welcome",
    segments: [ar(`أهلًا! أنا ${name}. تعال نتعلّم الإنجليزي سوا!`)],
  }),
  mapIntro: { id: "map-intro", segments: [ar("هاد بستاننا! يلا على درس الألوان.")] } as Line,
  mapNext: { id: "map-next", segments: [ar("برافو! خلّصت درس الألوان. الدرس الجاي بيجهز قريب!")] } as Line,
  mapLocked: { id: "map-locked", segments: [ar("هاد الدرس لسا مسكّر. خلّص اللي قبله أول.")] } as Line,
  mapSoon: { id: "map-soon", segments: [ar("هاد الدرس بيجهز قريب!")] } as Line,
  balloonsIntro: { id: "colors-intro", segments: [ar("اليوم رح نتعلّم الألوان! المس البالونات واسمع ألوانها.")] } as Line,
  balloonsDone: { id: "balloons-done", segments: [ar("برافو! سمعت كل الألوان. يلا نلعب!")] } as Line,
  lessonIntro: { id: "choose-intro", segments: [ar("اسمع الكلمة واختار اللون.")] } as Line,
  word: (c: ColorWord): Line => ({ id: `word-${c}`, segments: [en(EN[c])] }),
  correct: (c: ColorWord): Line => ({ id: `correct-${c}`, segments: [ar("برافو! هاد"), en(EN[c])] }),
  hint: { id: "hint", segments: [ar("قرّبت! اسمع كمان مرة.")] } as Line,
  reveal: (c: ColorWord): Line => ({ id: `reveal-${c}`, segments: [ar("هاد هو"), en(EN[c])] }),
  done: { id: "colors-done", segments: [ar("خلّصت درس الألوان! ربحت ملصق زيتونة.")] } as Line,
  timeUp: { id: "time-up", segments: [ar("لعبنا كتير اليوم! نكمّل بكرة. يلا باي!")] } as Line,
  elsewhere: { id: "elsewhere", segments: [ar("في درس مفتوح بشاشة تانية.")] } as Line,
  stickers: (n: number): Line => ({
    id: n === 0 ? "stickers-none" : "stickers-some",
    segments: [ar(n === 0 ? "لسا ما عندك ملصقات. خلّص درس وخذ أول ملصق!" : "شوف ملصقاتك! كل درس بتخلّصه بيعطيك ملصق جديد.")],
  }),
};

/** ترتيب البالونات من اليسار لليمين، زي K10 بفيجما */
export const BALLOONS: ColorWord[] = ["red", "yellow", "green", "blue", "orange"];

/** عدد خانات دفتر الملصقات (K8) */
export const STICKER_SLOTS = 10;

