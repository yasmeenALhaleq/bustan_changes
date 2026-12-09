import { useId, useState } from "react";
import { ParentShell } from "./ParentShell";
import styles from "./parents.module.css";

type Props = {
  send: (email: string) => Promise<void>;
  onLocal: () => void;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** دخول الأهل برابط سحري (P1)، وبعده «افحص إيميلك» (P6) */
export function Login({ send, onLocal }: Props) {
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const id = useId();
  const errId = useId();
  const error = EMAIL.test(email.trim()) ? null : "اكتب إيميل كامل، مثل name@example.com.";
  const showError = touched && error;

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    setTouched(true);
    if (error) {
      document.getElementById(id)?.focus();
      return;
    }
    setBusy(true);
    setFailed(false);
    try {
      await send(email.trim());
      setSent(email.trim());
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  if (sent)
    return (
      <ParentShell title="افحص إيميلك">
        <section className={styles.card} style={{ maxWidth: 640, marginInline: "auto" }}>
          <p>
            بعتنالك رابط دخول على <bdi dir="ltr">{sent}</bdi>. افتحه من هاد الجهاز.
          </p>
          {failed && <p className={styles.error}>ما قدرنا نبعت الرابط. جرّب كمان شوي.</p>}
          <div className={styles.actions}>
            <button type="button" className={styles.primary} disabled={busy} onClick={() => void submit()}>
              ابعت الرابط كمان مرة
            </button>
            <button type="button" className={styles.secondary} onClick={() => setSent(null)}>
              غيّر الإيميل
            </button>
          </div>
        </section>
      </ParentShell>
    );

  return (
    <ParentShell title="أهلًا بالأهل">
      <form className={styles.card} onSubmit={submit} noValidate style={{ maxWidth: 640, marginInline: "auto" }}>
        <p>اكتب إيميلك وبنبعتلك رابط دخول. ما في كلمة سر.</p>
        <div className={styles.field}>
          <label className={styles.label} htmlFor={id}>
            الإيميل
          </label>
          <input
            id={id}
            className={styles.input}
            type="email"
            dir="ltr"
            inputMode="email"
            autoComplete="email"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => setTouched(true)}
            aria-invalid={showError ? true : undefined}
            aria-describedby={showError ? errId : undefined}
          />
          {showError && (
            <p id={errId} className={styles.error}>
              {error}
            </p>
          )}
        </div>
        {failed && <p className={styles.error}>ما قدرنا نبعت الرابط. افحص الاتصال وجرّب كمان مرة.</p>}
        <div className={styles.actions}>
          <button type="submit" className={styles.primary} disabled={busy}>
            {busy ? "عم نبعت…" : "ابعتلي رابط الدخول"}
          </button>
          <button type="button" className={styles.link} onClick={onLocal}>
            جرّبي بدون حساب (على هاد الجهاز بس)
          </button>
        </div>
        <p className={styles.hint}>بنستخدم الإيميل بس لتسجيل الدخول. ما بنبعت إعلانات.</p>
      </form>
    </ParentShell>
  );
}
