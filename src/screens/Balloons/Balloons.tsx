import { useEffect, useState } from "react";
import { lineText } from "../../audio/lineText";
import { useSpeaker } from "../../audio/useSpeaker";
import { Character, type CharacterMood, type CharacterName } from "../../components/Character/Character";
import { Icon } from "../../components/Icon/Icon";
import { SpeechBubble } from "../../components/SpeechBubble/SpeechBubble";
import { BALLOONS, COLOR_SWATCH, type ColorWord, LINES, colorEn } from "../../content/unit1";
import styles from "./Balloons.module.css";

type Props = {
  companion: CharacterName;
  onExit: () => void;
  onDone: () => void;
  balloons?: ColorWord[];
};

/**
 * نشاط «المس واكتشف» (K10 بفيجما): أول خطوة بدرس الألوان، قبل «اسمع واختار».
 * ما في صح وغلط: كل بالون بيطلع ويقول لونه. لما يلمس الكل، بيظهر زر «يلا نلعب».
 */
export function Balloons({ companion, onExit, onDone, balloons = BALLOONS }: Props) {
  const [touched, setTouched] = useState<ColorWord[]>([]);
  const [active, setActive] = useState<ColorWord | null>(null);
  const [mood, setMood] = useState<CharacterMood>("idle");
  const { speak, talking, caption } = useSpeaker(companion);
  const allDone = touched.length === balloons.length;

  useEffect(() => {
    void speak(LINES.balloonsIntro);
  }, [speak]);

  async function touch(c: ColorWord) {
    setActive(c);
    const next = touched.includes(c) ? touched : [...touched, c];
    setTouched(next);
    await speak(LINES.word(c));
    if (next.length === balloons.length && next !== touched) {
      setMood("happy");
      await speak(LINES.balloonsDone);
      setMood("idle");
    }
  }

  return (
    <main className={styles.screen}>
      <header className={styles.top}>
        <button type="button" className={styles.iconButton} onClick={onExit} aria-label="رجوع عالبستان">
          <Icon name="close" size={32} />
        </button>
        <ol className={styles.progress} aria-label={`لمست ${touched.length} من ${balloons.length}`}>
          {balloons.map((c, i) => (
            <li key={c} data-state={i < touched.length ? "done" : "next"} />
          ))}
        </ol>
        <span className={styles.spacer} />
      </header>

      <ul className={styles.sky}>
        {balloons.map((c, i) => (
          <li key={c} className={styles.slot} style={{ "--i": i } as React.CSSProperties}>
            <button
              type="button"
              className={styles.balloon}
              data-color={c}
              data-active={active === c || undefined}
              onClick={() => void touch(c)}
              aria-label={colorEn(c)}
            >
              <svg viewBox="0 0 120 280" aria-hidden="true">
                <path className={styles.string} d="M60 150c-6 30 8 50 0 80s6 40 2 48" />
                <ellipse cx="60" cy="75" rx="58" ry="74" fill={COLOR_SWATCH[c]} />
                <ellipse cx="38" cy="46" rx="9" ry="16" fill="var(--paper-50)" opacity="0.45" />
              </svg>
              {active === c && (
                <span className={styles.stars} aria-hidden="true">
                  <Icon name="star" size={36} />
                  <Icon name="star" size={28} />
                  <Icon name="star" size={32} />
                  <Icon name="star" size={26} />
                </span>
              )}
            </button>
            {active === c && (
              <button type="button" className={styles.chip} onClick={() => void speak(LINES.word(c))} aria-label={`اسمع ${colorEn(c)} كمان مرة`}>
                <Icon name="replay" size={32} />
                <span lang="en" dir="ltr">
                  {colorEn(c)}
                </span>
              </button>
            )}
          </li>
        ))}
      </ul>

      <footer className={styles.companion}>
        <Character name={companion} mood={mood} talking={talking} className={styles.character} />
        {/* الكلمة نفسها ظاهرة جنب البالون، فالفقاعة بس للجمل */}
        {caption && !caption.id.startsWith("word-") && <SpeechBubble>{lineText(caption)}</SpeechBubble>}
        {allDone && (
          <button type="button" className={styles.play} onClick={onDone}>
            يلا نلعب
          </button>
        )}
      </footer>
    </main>
  );
}
