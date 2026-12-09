/**
 * بيطبع كل جمل الشخصيات كـ JSON، عشان سكربت الأصوات (make-voices.py) يقراها.
 * التشغيل: node --experimental-strip-types scripts/export-lines.ts
 */
import { COLOR_ROUNDS, LINES } from "../src/content/unit1.ts";

const NAMES = { zaid: "زيد", nor: "نور" } as const;
const colors = COLOR_ROUNDS.map((r) => r.target);

const shared = [
  LINES.mapIntro,
  LINES.mapNext,
  LINES.mapLocked,
  LINES.mapSoon,
  LINES.balloonsIntro,
  LINES.balloonsDone,
  LINES.lessonIntro,
  ...colors.map(LINES.word),
  ...colors.map(LINES.correct),
  LINES.hint,
  ...colors.map(LINES.reveal),
  LINES.done,
  LINES.stickers(0),
  LINES.stickers(1),
];

const out = Object.fromEntries(
  Object.entries(NAMES).map(([who, name]) => [who, [LINES.welcome(name), ...shared]]),
);
console.log(JSON.stringify(out, null, 2));
