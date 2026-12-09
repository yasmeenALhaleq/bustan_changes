import { useCallback, useEffect, useState } from "react";
import { lineText } from "../../audio/lineText";
import { useSpeaker } from "../../audio/useSpeaker";
import { Character, type CharacterMood, type CharacterName } from "../../components/Character/Character";
import { Icon } from "../../components/Icon/Icon";
import { SpeechBubble } from "../../components/SpeechBubble/SpeechBubble";
import { COLOR_ROUNDS, COLOR_SWATCH, type ColorWord, LINES, colorEn } from "../../content/unit1";
import styles from "./ListenChoose.module.css";

type CardState = "default" | "correct" | "hint" | "tried";

type Props = {
  companion: CharacterName;
  onExit: () => void;
  onComplete: () => void;
  /** لكل كلمة: جابها صح من أول محاولة؟ (للوحة الأهل) */
  onWord?: (word: ColorWord, firstTry: boolean) => void;
  rounds?: typeof COLOR_ROUNDS;
};

/**
 * نشاط «اسمع واختار» (K3–K5 بفيجما).
 * صح: البطاقة بإطار زيتي والرفيق بيفرح. غلط: ولا أحمر ولا صوت عقاب؛ الرفيق بيفكّر وبيعيد الكلمة.
 * بعد محاولتين غلط بيضوّي الجواب الصح (B7)، والطفل بيضغط عليه ليكمّل.
 */
export function ListenChoose({ companion, onExit, onComplete, onWord, rounds = COLOR_ROUNDS }: Props) {
  const [index, setIndex] = useState(0);
  const [tried, setTried] = useState<ColorWord[]>([]);
  const [solved, setSolved] = useState(false);
  const [mood, setMood] = useState<CharacterMood>("idle");
  const { speak, talking, caption } = useSpeaker(companion);

  const round = rounds[index];
  const revealed = tried.length >= 2;

  const playWord = useCallback(() => speak(LINES.word(round.target)), [speak, round.target]);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (index === 0) await speak(LINES.lessonIntro);
      if (alive) await speak(LINES.word(round.target));
    })();
    return () => {
      alive = false;
    };
  }, [index, round.target, speak]);

  async function choose(choice: ColorWord) {
    if (solved || tried.includes(choice)) return;

    if (choice === round.target) {
      onWord?.(choice, tried.length === 0);
      setSolved(true);
      setMood("happy");
      await speak(LINES.correct(choice));
      setMood("idle");
      if (index + 1 < rounds.length) {
        setIndex(index + 1);
        setTried([]);
        setSolved(false);
      } else {
        onComplete();
      }
      return;
    }

    const next = [...tried, choice];
    setTried(next);
    setMood("thinking");
    if (next.length >= 2) {
      await speak(LINES.reveal(round.target));
    } else {
      await speak(LINES.hint);
      await playWord();
    }
    setMood("idle");
  }

  function cardState(c: ColorWord): CardState {
    if (solved && c === round.target) return "correct";
    if (revealed && c === round.target) return "hint";
    if (tried.includes(c)) return "tried";
    return "default";
  }

  return (
    <main className={styles.screen}>
      <header className={styles.top}>
        <button type="button" className={styles.iconButton} onClick={onExit} aria-label="رجوع عالبستان">
          <Icon name="close" size={32} />
        </button>
        <ol className={styles.progress} aria-label={`سؤال ${index + 1} من ${rounds.length}`}>
          {rounds.map((r, i) => (
            <li key={r.target} data-state={i < index ? "done" : i === index ? "now" : "next"} />
          ))}
        </ol>
        <span className={styles.spacer} />
      </header>

      <section className={styles.prompt}>
        <button type="button" className={styles.replay} onClick={() => void playWord()} aria-label="اسمع الكلمة">
          <Icon name="replay" size={44} />
        </button>
        <p className={styles.word} lang="en" dir="ltr">
          {colorEn(round.target)}
        </p>
      </section>

      <ul className={styles.cards} data-revealed={revealed || undefined}>
        {round.choices.map((c) => (
          <li key={c}>
            <button
              type="button"
              className={styles.card}
              data-state={cardState(c)}
              onClick={() => void choose(c)}
              aria-label={colorEn(c)}
              aria-pressed={solved && c === round.target}
            >
              <span className={styles.swatch} style={{ background: COLOR_SWATCH[c] }} />
              {cardState(c) === "correct" && (
                <span className={styles.badge}>
                  <Icon name="check" size={36} />
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>

      <footer className={styles.companion}>
        <Character name={companion} mood={mood} talking={talking} className={styles.character} />
        {caption && <SpeechBubble>{lineText(caption)}</SpeechBubble>}
      </footer>
    </main>
  );
}
