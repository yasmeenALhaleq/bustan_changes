import { useEffect } from "react";
import { lineText } from "../../audio/lineText";
import { useSpeaker } from "../../audio/useSpeaker";
import { Character, type CharacterName } from "../../components/Character/Character";
import { Icon } from "../../components/Icon/Icon";
import { SpeechBubble } from "../../components/SpeechBubble/SpeechBubble";
import { LINES } from "../../content/unit1";
import styles from "./TimeUp.module.css";

type Props = { companion: CharacterName; onBye: () => void };

/** خلص وقت اليوم (K12): سما المسا، والرفيق بيودّع، والدروس مسكّرة لبكرة */
export function TimeUp({ companion, onBye }: Props) {
  const { speak, talking, caption } = useSpeaker(companion);

  useEffect(() => {
    void speak(LINES.timeUp);
  }, [speak]);

  return (
    <main className={styles.screen}>
      <section className={styles.content}>
        <h1 className={styles.title}>خلص وقت اليوم</h1>
        <div className={styles.lock}>
          <Icon name="lock" size={56} />
          <span>بكرة</span>
        </div>
        {caption && <SpeechBubble>{lineText(caption)}</SpeechBubble>}
        <button type="button" className={styles.bye} onClick={onBye}>
          باي باي
        </button>
      </section>
      <Character name={companion} mood="happy" talking={talking} className={styles.character} />
    </main>
  );
}

/** الدرس مفتوح بشاشة تانية (K13) */
export function Elsewhere({ companion, onHere, onBack }: { companion: CharacterName; onHere: () => void; onBack: () => void }) {
  const { speak, talking, caption } = useSpeaker(companion);

  useEffect(() => {
    void speak(LINES.elsewhere);
  }, [speak]);

  return (
    <main className={`${styles.screen} ${styles.day}`}>
      <section className={styles.content}>
        <h1 className={styles.title}>الدرس مفتوح بشاشة تانية</h1>
        {caption && <SpeechBubble>{lineText(caption)}</SpeechBubble>}
        <div className={styles.actions}>
          <button type="button" className={styles.bye} onClick={onHere}>
            العب هون
          </button>
          <button type="button" className={styles.ghost} onClick={onBack}>
            عالبستان
          </button>
        </div>
      </section>
      <Character name={companion} mood="thinking" talking={talking} className={styles.character} />
    </main>
  );
}
