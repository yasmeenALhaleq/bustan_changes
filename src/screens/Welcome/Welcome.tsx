import { useState } from "react";
import { lineText } from "../../audio/lineText";
import { useSpeaker } from "../../audio/useSpeaker";
import { Character, type CharacterMood, type CharacterName } from "../../components/Character/Character";
import { SpeechBubble } from "../../components/SpeechBubble/SpeechBubble";
import { LINES } from "../../content/unit1";
import styles from "./Welcome.module.css";

// كم بيضل الرفيق فرحان بعد الضغطة: 3 نطّات (كل نطّة 0.7 ثانية)
export const HAPPY_MS = 2100;

const NAMES: Record<CharacterName, string> = {
  zaid: "زيد",
  nor: "نور",
};

type Props = {
  /** الرفيق اللي اختاره الطفل (زيد أو نور) */
  companion?: CharacterName;
  /** بعد الترحيب: عالبستان */
  onStart?: () => void;
};

export function Welcome({ companion = "zaid", onStart }: Props) {
  const [mood, setMood] = useState<CharacterMood>("idle");
  const [busy, setBusy] = useState(false);
  const { speak, talking, caption } = useSpeaker(companion);

  async function start() {
    if (busy) return;
    setBusy(true);
    setMood("happy");
    const hop = new Promise((r) => setTimeout(r, HAPPY_MS));
    await Promise.all([speak(LINES.welcome(NAMES[companion])), hop]);
    setMood("idle");
    setBusy(false);
    onStart?.();
  }

  return (
    <main className={styles.screen}>
      <section className={styles.card}>
        <div className={styles.hero}>
          {caption && <SpeechBubble className={styles.bubble}>{lineText(caption)}</SpeechBubble>}
          <Character name={companion} mood={mood} talking={talking} />
        </div>
        <h1 className={styles.title}>أهلًا! أنا {NAMES[companion]}</h1>
        <p className={styles.lead}>تعال نتعلّم الإنجليزي سوا في بستان الزيتون.</p>
        <button type="button" className={styles.start} onClick={() => void start()}>
          يلا نبدأ
        </button>
      </section>
    </main>
  );
}
