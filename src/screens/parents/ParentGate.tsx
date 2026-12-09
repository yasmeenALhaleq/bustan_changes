import { useMemo, useState } from "react";
import { Icon } from "../../components/Icon/Icon";
import { arNum } from "../../lib/arabicNumber";
import styles from "./ParentGate.module.css";

const WORDS = ["صفر", "واحد", "اتنين", "تلاتة", "أربعة", "خمسة", "ستة", "سبعة", "تمانية", "تسعة"];
const KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];

function newCode(): number[] {
  return Array.from({ length: 3 }, () => Math.floor(Math.random() * 10));
}

type Props = { onPass: () => void; onCancel: () => void; code?: number[] };

/**
 * بوابة الأهل (P2، B3): ٣ أرقام مكتوبة بالكلمات. الطفل اللي ما بيقرا ما بيعرف يفتحها،
 * واللمسات العشوائية فرصتها ١ من ١٠٠٠ (AC-P7). الغلط بيغيّر الأرقام.
 */
export function ParentGate({ onPass, onCancel, code: fixed }: Props) {
  const [code, setCode] = useState(() => fixed ?? newCode());
  const [typed, setTyped] = useState<number[]>([]);
  const [wrong, setWrong] = useState(false);
  const prompt = useMemo(() => code.map((n) => WORDS[n]).join("، "), [code]);

  function press(n: number) {
    const next = [...typed, n];
    if (next.length < code.length) {
      setTyped(next);
      return;
    }
    if (next.every((d, i) => d === code[i])) {
      onPass();
      return;
    }
    setWrong(true);
    setTyped([]);
    setCode(fixed ?? newCode());
    setTimeout(() => setWrong(false), 500);
  }

  return (
    <main className={styles.screen}>
      <button type="button" className={styles.close} onClick={onCancel} aria-label="رجوع">
        <Icon name="close" size={32} />
      </button>
      <section className={styles.card} data-wrong={wrong || undefined} aria-labelledby="gate-title">
        <h1 id="gate-title" className={styles.title}>
          هاي المنطقة للأهل
        </h1>
        <p className={styles.prompt} aria-live="polite">
          {wrong ? "مش هيك. جرّب هالأرقام: " : "اضغط الأرقام: "}
          {prompt}
        </p>
        <ol className={styles.dots} aria-label={`${typed.length} من ${code.length}`}>
          {code.map((_, i) => (
            <li key={i} data-on={i < typed.length || undefined} />
          ))}
        </ol>
        <div className={styles.keys}>
          {KEYS.map((n) => (
            <button key={n} type="button" className={styles.key} onClick={() => press(n)} aria-label={WORDS[n]}>
              {arNum(n)}
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
