import { useEffect } from "react";
import { lineText } from "../../audio/lineText";
import { useSpeaker } from "../../audio/useSpeaker";
import { Character, type CharacterName } from "../../components/Character/Character";
import { Icon } from "../../components/Icon/Icon";
import { SpeechBubble } from "../../components/SpeechBubble/SpeechBubble";
import { LINES } from "../../content/unit1";
import styles from "./LessonComplete.module.css";

/** خلص الدرس (K6 بفيجما): ملصق جديد والرفيق فرحان */
export function LessonComplete({ companion, onAgain, onMap }: { companion: CharacterName; onAgain: () => void; onMap: () => void }) {
  const { speak, talking, caption } = useSpeaker(companion);

  useEffect(() => {
    void speak(LINES.done);
  }, [speak]);

  return (
    <main className={styles.screen}>
      <section className={styles.content}>
        <h1 className={styles.title}>خلّصت درس الألوان!</h1>
        <div className={styles.sticker}>
          <Icon name="olive" size={96} />
        </div>
        {caption && <SpeechBubble>{lineText(caption)}</SpeechBubble>}
        <div className={styles.actions}>
          <button type="button" className={styles.primary} onClick={onMap}>
            عالبستان
          </button>
          <button type="button" className={styles.sun} onClick={onAgain}>
            كمان مرة
          </button>
        </div>
      </section>
      <Character name={companion} mood="happy" talking={talking} className={styles.character} />
    </main>
  );
}
