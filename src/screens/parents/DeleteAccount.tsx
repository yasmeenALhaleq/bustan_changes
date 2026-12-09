import { useId, useState } from "react";
import styles from "./parents.module.css";
import { useDialog } from "./useDialog";

const WORD = "احذف";

type Props = { onDelete: () => void; onClose: () => void; signedIn?: boolean; failed?: boolean };

/** تأكيد حذف كل البيانات (P5): لازم تكتب «احذف» */
export function DeleteAccount({ onDelete, onClose, signedIn, failed }: Props) {
  const [typed, setTyped] = useState("");
  const ref = useDialog<HTMLDivElement>(onClose);
  const inputId = useId();
  const ok = typed.trim() === WORD;

  return (
    <div className={styles.scrim} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className={styles.dialog} role="alertdialog" aria-modal="true" aria-labelledby="del-title" aria-describedby="del-desc">
        <h2 id="del-title">حذف كل البيانات؟</h2>
        <p id="del-desc">
          {signedIn
            ? "رح ينحذف الحساب وكل إشي عن الأطفال: الأسماء، والتقدّم، والملصقات، والإعدادات، من الخادم ومن هاد الجهاز. ما في رجعة."
            : "رح ينحذف كل إشي عن الأطفال من هاد الجهاز: الأسماء، والتقدّم، والملصقات، والإعدادات. ما في رجعة."}
        </p>
        <p className={styles.note}>
          {signedIn
            ? "إذا التطبيق مثبّت على جهاز تاني مش متصل، بياناته بتنمسح أول ما يتصل، أو احذفوا التطبيق منه."
            : "إذا التطبيق مفتوح على جهاز تاني، احذفوا البيانات منه كمان."}
        </p>
        {failed && <p className={styles.error}>ما قدرنا نحذف الحساب هلّق. افحصوا الاتصال وجرّبوا كمان مرة.</p>}
        <div className={styles.field} style={{ marginTop: 24 }}>
          <label className={styles.label} htmlFor={inputId}>
            اكتب «{WORD}» للتأكيد
          </label>
          <input id={inputId} className={styles.input} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.secondary} onClick={onClose}>
            لا، رجّعني
          </button>
          <button type="button" className={styles.danger} disabled={!ok} onClick={onDelete}>
            احذف كل البيانات
          </button>
        </div>
      </div>
    </div>
  );
}
