import { useEffect, useState } from "react";
import { lineText } from "../../audio/lineText";
import { useSpeaker } from "../../audio/useSpeaker";
import { Character, type CharacterName } from "../../components/Character/Character";
import { Icon } from "../../components/Icon/Icon";
import { SpeechBubble } from "../../components/SpeechBubble/SpeechBubble";
import { LESSONS, LINES, type LessonId } from "../../content/unit1";
import { arNum } from "../../lib/arabicNumber";
import { type Progress, lessonStates } from "../../state/progress";
import styles from "./GardenMap.module.css";

/** مواقع الدروس على الخريطة، من شاشة K1 بفيجما (1194×834). الدرس الأول عاليمين (x من اليسار زي فيجما). */
const W = 1194;
const H = 834;
const SPOTS: [number, number][] = [
  [1010, 620],
  [800, 480],
  [590, 600],
  [380, 470],
  [170, 600],
];

const PATH = SPOTS.reduce((d, [x, y], i) => {
  if (i === 0) return `M ${x} ${y}`;
  const [x0, y0] = SPOTS[i - 1];
  const mx = (x0 + x) / 2;
  return `${d} C ${mx} ${y0} ${mx} ${y} ${x} ${y}`;
}, "");

const pct = (v: number, of: number) => `${(v / of) * 100}%`;

type Props = {
  companion: CharacterName;
  progress: Progress;
  onOpenLesson: (id: LessonId) => void;
  onOpenStickers: () => void;
  /** زر صغير للأهل (بيروح على بوابة الأهل) */
  onParents?: () => void;
};

export function GardenMap({ companion, progress, onOpenLesson, onOpenStickers, onParents }: Props) {
  const states = lessonStates(progress);
  const { speak, talking, caption } = useSpeaker(companion);
  const [shake, setShake] = useState<LessonId | null>(null);

  const openIndex = Math.max(
    0,
    LESSONS.findIndex((l) => states[l.id] === "open"),
  );
  const [cx, cy] = SPOTS[openIndex];
  /** الرفيق واقف فوق الدرس المفتوح، والفقاعة عالجهة الفاضية (بعيد عن الشمس والدروس) */
  const bubbleSide = cx > W / 2 ? "start" : "end";
  const intro = states.colors === "done" ? LINES.mapNext : LINES.mapIntro;

  useEffect(() => {
    void speak(intro);
  }, [speak, intro]);

  function tap(id: LessonId) {
    const lesson = LESSONS.find((l) => l.id === id)!;
    if (states[id] === "locked") {
      setShake(id);
      setTimeout(() => setShake(null), 500);
      void speak(LINES.mapLocked);
      return;
    }
    if (!lesson.playable) {
      void speak(LINES.mapSoon);
      return;
    }
    onOpenLesson(id);
  }

  return (
    <main className={styles.screen}>
      <div className={styles.stage}>
        <svg className={styles.scene} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
          <circle cx="210" cy="100" r="60" fill="var(--sun-400)" />
          <ellipse cx="250" cy="770" rx="450" ry="350" fill="var(--olive-200)" />
          <ellipse cx="1000" cy="820" rx="500" ry="350" fill="var(--olive-200)" />
          <rect y="560" width={W} height={H - 560} fill="var(--olive-200)" />
          <g fill="var(--earth-500)">
            <rect x="91" y="420" width="18" height="70" rx="6" />
            <rect x="1077" y="399" width="20" height="77" rx="6" />
          </g>
          <g fill="var(--olive-500)">
            <ellipse cx="100" cy="385" rx="70" ry="55" />
            <ellipse cx="1087" cy="360" rx="77" ry="60" />
          </g>
          <path d={PATH} stroke="var(--paper-50)" strokeWidth="18" strokeLinecap="round" strokeDasharray="2 30" fill="none" />
        </svg>

        <h1 className={styles.title}>بستان الزيتون</h1>

        <button type="button" className={styles.stickers} onClick={onOpenStickers} aria-label={`ملصقاتي: ${arNum(progress.stickers)}`}>
          <Icon name="star" size={40} />
          <span>{arNum(progress.stickers)}</span>
        </button>

        {onParents && (
          <button type="button" className={styles.parents} onClick={onParents} aria-label="للأهل">
            <Icon name="parents" size={32} />
          </button>
        )}

        <ol className={styles.lessons}>
          {LESSONS.map((lesson, i) => {
            const state = states[lesson.id];
            const [x, y] = SPOTS[i];
            return (
              <li key={lesson.id} className={styles.spot} style={{ left: pct(x, W), top: pct(y, H) }}>
                <button
                  type="button"
                  className={styles.node}
                  data-state={state}
                  data-shake={shake === lesson.id || undefined}
                  onClick={() => tap(lesson.id)}
                  aria-label={`${lesson.title}${state === "done" ? "، خلص" : state === "locked" ? "، مسكّر" : ""}`}
                >
                  {state === "done" && <Icon name="check" size={44} />}
                  {state === "locked" && <Icon name="lock" size={40} />}
                  {state === "open" && <span className={styles.number}>{arNum(i + 1)}</span>}
                </button>
                <span className={styles.label} aria-hidden="true">
                  {lesson.title}
                </span>
              </li>
            );
          })}
        </ol>

        <div className={styles.companion} data-bubble={bubbleSide} style={{ left: pct(cx, W), top: pct(cy - 80, H) }}>
          {caption && <SpeechBubble className={styles.bubble}>{lineText(caption)}</SpeechBubble>}
          <button type="button" className={styles.companionButton} onClick={() => void speak(intro)} aria-label="اسمع كمان مرة">
            <Character name={companion} talking={talking} />
          </button>
        </div>
      </div>
    </main>
  );
}
