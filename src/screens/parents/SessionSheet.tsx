import { useState } from "react";
import { minutes as minutesLabel } from "../../lib/arabicNumber";
import { SESSION_OPTIONS } from "../../state/family";
import styles from "./parents.module.css";
import { useDialog } from "./useDialog";

type Props = { nickname: string; minutes: number; onSave: (m: number) => void; onClose: () => void };

/** تعديل وقت الجلسة (P8، B9) */
export function SessionSheet({ nickname, minutes, onSave, onClose }: Props) {
  const [value, setValue] = useState(minutes);
  const ref = useDialog<HTMLDivElement>(onClose);

  return (
    <div className={`${styles.scrim} ${styles.sheetScrim}`} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className={`${styles.dialog} ${styles.sheet}`} role="dialog" aria-modal="true" aria-labelledby="sheet-title">
        <h2 id="sheet-title">وقت الجلسة لـ{nickname}</h2>
        <p>بعد ما يخلص الوقت، الرفيق بيودّع الطفل بعد النشاط اللي شغّال، والدروس بتتسكّر لبكرة.</p>
        <div className={styles.chips} role="radiogroup" aria-label="كم دقيقة باليوم">
          {SESSION_OPTIONS.map((m) => (
            <button key={m} type="button" role="radio" aria-checked={value === m} className={styles.chip} onClick={() => setValue(m)}>
              {minutesLabel(m)}
            </button>
          ))}
        </div>
        <p className={styles.note}>
          الوقت محسوب على هاد الجهاز. إذا الطفل لعب على أكتر من جهاز بنفس اليوم، ممكن يلعب أكتر من الحد شوي.
        </p>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} onClick={() => onSave(value)}>
            احفظ
          </button>
          <button type="button" className={styles.secondary} onClick={onClose}>
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
}
