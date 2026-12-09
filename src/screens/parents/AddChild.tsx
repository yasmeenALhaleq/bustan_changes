import { useId, useState } from "react";
import { Character, type CharacterName } from "../../components/Character/Character";
import { AGE_LABEL, type AgeGroup, type Child } from "../../state/family";
import { ParentShell } from "./ParentShell";
import styles from "./parents.module.css";

const AGES: AgeGroup[] = ["kg1", "kg2", "g1"];
const COMPANIONS: { id: CharacterName; name: string }[] = [
  { id: "zaid", name: "زيد" },
  { id: "nor", name: "نور" },
];
const MAX_NAME = 20;

type Props = {
  /** أول مرة: ما في رجوع، والزر «احفظ وابدأ» */
  first?: boolean;
  onSave: (input: Omit<Child, "id" | "sessionMinutes">) => void;
  onCancel?: () => void;
};

/** إضافة طفل (P3، B2): اسم دلع، والعمر، والرفيق */
export function AddChild({ first, onSave, onCancel }: Props) {
  const [nickname, setNickname] = useState("");
  const [age, setAge] = useState<AgeGroup>("kg2");
  const [companion, setCompanion] = useState<CharacterName>("zaid");
  const [touched, setTouched] = useState(false);
  const nameId = useId();
  const hintId = useId();
  const errorId = useId();

  const trimmed = nickname.trim();
  const error = trimmed.length === 0 ? "اكتب اسم دلع للطفل." : null;
  const showError = touched && error;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (error) {
      document.getElementById(nameId)?.focus();
      return;
    }
    onSave({ nickname: trimmed, age, companion });
  }

  return (
    <ParentShell title={first ? "أهلًا بالأهل! ضيفوا أول طفل" : "إضافة طفل"} action={onCancel && { label: "رجوع", onClick: onCancel }}>
      <form className={styles.card} onSubmit={submit} noValidate style={{ maxWidth: 640, marginInline: "auto" }}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor={nameId}>
            اسم الدلع
          </label>
          <input
            id={nameId}
            className={styles.input}
            value={nickname}
            maxLength={MAX_NAME}
            autoComplete="off"
            onChange={(e) => setNickname(e.target.value)}
            onBlur={() => setTouched(true)}
            aria-invalid={showError ? true : undefined}
            aria-describedby={showError ? errorId : hintId}
          />
          {showError ? (
            <p id={errorId} className={styles.error}>
              {error}
            </p>
          ) : (
            <p id={hintId} className={styles.hint}>
              مش الاسم الحقيقي، مثلًا: سمسم. الرفيق بيناديه فيه.
            </p>
          )}
        </div>

        <fieldset className={styles.field} style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className={styles.label}>العمر</legend>
          <div className={styles.chips} role="radiogroup">
            {AGES.map((a) => (
              <button key={a} type="button" role="radio" aria-checked={age === a} className={styles.chip} onClick={() => setAge(a)}>
                {AGE_LABEL[a]}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className={styles.field} style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className={styles.label}>مين بدّه يرافقه؟</legend>
          <div className={styles.picks} role="radiogroup">
            {COMPANIONS.map((c) => (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={companion === c.id}
                className={styles.pick}
                onClick={() => setCompanion(c.id)}
              >
                <span className={styles.pickArt} aria-hidden="true">
                  <Character name={c.id} />
                </span>
                {c.name}
              </button>
            ))}
          </div>
        </fieldset>

        <div className={styles.actions}>
          <button type="submit" className={styles.primary}>
            {first ? "احفظ وابدأ" : "احفظ"}
          </button>
        </div>
      </form>
    </ParentShell>
  );
}
