import { useEffect } from "react";
import { lineText } from "../../audio/lineText";
import { useSpeaker } from "../../audio/useSpeaker";
import { Character, type CharacterName } from "../../components/Character/Character";
import { Icon } from "../../components/Icon/Icon";
import { SpeechBubble } from "../../components/SpeechBubble/SpeechBubble";
import { LINES, STICKER_SLOTS } from "../../content/unit1";
import { arNum } from "../../lib/arabicNumber";
import styles from "./StickerBook.module.css";

type Props = { companion: CharacterName; stickers: number; onBack: () => void };

/** دفتر الملصقات (K8 بفيجما): الملصقات اللي ربحها، والباقي خانات فاضية عليها «؟» */
export function StickerBook({ companion, stickers, onBack }: Props) {
  const { speak, talking, caption } = useSpeaker(companion);
  const earned = Math.min(stickers, STICKER_SLOTS);

  useEffect(() => {
    void speak(LINES.stickers(stickers));
  }, [speak, stickers]);

  return (
    <main className={styles.screen}>
      <header className={styles.top}>
        <button type="button" className={styles.iconButton} onClick={onBack} aria-label="رجوع عالبستان">
          <Icon name="back" size={32} />
        </button>
        <h1 className={styles.title}>ملصقاتي</h1>
        <span className={styles.spacer} />
      </header>

      <section className={styles.book} aria-label={`عندك ${arNum(earned)} من ${arNum(STICKER_SLOTS)} ملصقات`}>
        <ul className={styles.grid}>
          {Array.from({ length: STICKER_SLOTS }, (_, i) => (
            <li key={i} className={styles.slot} data-earned={i < earned || undefined}>
              {i < earned ? <Icon name="olive" size={64} /> : <span aria-hidden="true">؟</span>}
            </li>
          ))}
        </ul>
      </section>

      <div className={styles.companion}>
        <Character name={companion} mood={earned > 0 ? "happy" : "idle"} talking={talking} className={styles.character} />
        {caption && <SpeechBubble className={styles.bubble}>{lineText(caption)}</SpeechBubble>}
      </div>
    </main>
  );
}
