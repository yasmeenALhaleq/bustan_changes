import { useState } from "react";
import type { CharacterName } from "../../components/Character/Character";
import { COLOR_ROUNDS, LESSONS, colorEn } from "../../content/unit1";
import { arNum, minutes } from "../../lib/arabicNumber";
import { AGE_LABEL, type Family, MAX_CHILDREN, childData, weekMinutes, wordState } from "../../state/family";
import { DeleteAccount } from "./DeleteAccount";
import d from "./Dashboard.module.css";
import { ParentShell } from "./ParentShell";
import { SessionSheet } from "./SessionSheet";
import styles from "./parents.module.css";

/** كلمات الدروس اللي بتنلعب هلّق */
const WORDS = COLOR_ROUNDS.map((r) => r.target);
const NAMES: Record<CharacterName, string> = { zaid: "زيد", nor: "نور" };

type Props = {
  family: Family;
  childId: string;
  onSelect: (id: string) => void;
  onSessionMinutes: (id: string, m: number) => void;
  onCompanion: (id: string, c: CharacterName) => void;
  onAddChild: () => void;
  /** بترجع false إذا الحذف ما زبط (ما في اتصال مثلًا) */
  onDeleteAll: () => Promise<boolean>;
  onBack: () => void;
  /** داخل بحساب: «تسجيل خروج». بدون حساب: «احفظوا التقدّم بحساب» */
  onSignOut?: () => void;
  signedIn?: boolean;
};

/** لوحة الأهل (P4، B10) */
export function Dashboard({ family, childId, onSelect, onSessionMinutes, onCompanion, onAddChild, onDeleteAll, onBack, onSignOut, signedIn }: Props) {
  const [sheet, setSheet] = useState(false);
  const [del, setDel] = useState(false);
  const [delError, setDelError] = useState(false);
  const child = family.children.find((c) => c.id === childId) ?? family.children[0];
  const data = childData(family, child.id);
  const mastered = WORDS.filter((w) => wordState(data.words[w]) === "mastered");
  const practice = WORDS.filter((w) => wordState(data.words[w]) === "practice");
  const later = WORDS.filter((w) => wordState(data.words[w]) === "new");

  return (
    <ParentShell title={`${child.nickname} · ${AGE_LABEL[child.age]}`} action={{ label: "رجوع للأطفال", onClick: onBack }}>
      {family.children.length > 1 && (
        <nav className={d.tabs} aria-label="الأطفال">
          {family.children.map((c) => (
            <button key={c.id} type="button" className={styles.chip} aria-pressed={c.id === child.id} onClick={() => onSelect(c.id)}>
              {c.nickname}
            </button>
          ))}
        </nav>
      )}

      <section className={d.stats} aria-label="ملخص">
        <Stat label="دروس خلصت" value={`${arNum(data.completed.length)} من ${arNum(LESSONS.length)}`} />
        <Stat label="كلمات جديدة" value={arNum(mastered.length)} />
        <Stat label="وقت اللعب هالأسبوع" value={minutes(weekMinutes(data))} />
        <Stat label="ملصقات" value={arNum(data.stickers)} />
      </section>

      <div className={d.grid}>
        <div className={d.main}>
          <section className={styles.card}>
            <h2>الكلمات اللي تعلّمها</h2>
            {mastered.length === 0 && <p className={styles.hint}>لسا ولا كلمة. بس يلعب درس الألوان، بتطلع هون.</p>}
            <WordList words={mastered} kind="mastered" />
            {practice.length > 0 && (
              <>
                <h3 className={d.sub}>بدها تمرين</h3>
                <WordList words={practice} kind="practice" />
              </>
            )}
            {later.length > 0 && (
              <>
                <h3 className={d.sub}>لسا ما وصلها</h3>
                <WordList words={later} kind="new" />
              </>
            )}
          </section>

          <section className={styles.card}>
            <h2>اقتراح للبيت</h2>
            <p>
              اسألوا {child.nickname} عن لون أغراضه وهو بيلبس: <span lang="en" dir="ltr">"What color is it?"</span>
            </p>
          </section>
        </div>

        <section className={`${styles.card} ${d.settings}`} aria-labelledby="settings-title">
          <h2 id="settings-title">الإعدادات</h2>
          <dl className={d.rows}>
            <div>
              <dt>وقت الجلسة</dt>
              <dd>
                {minutes(child.sessionMinutes)} باليوم
                <button type="button" className={styles.link} onClick={() => setSheet(true)}>
                  تعديل
                </button>
              </dd>
            </div>
            <div>
              <dt>الرفيق</dt>
              <dd>
                {NAMES[child.companion]}
                <button
                  type="button"
                  className={styles.link}
                  onClick={() => onCompanion(child.id, child.companion === "zaid" ? "nor" : "zaid")}
                >
                  بدّل لـ{NAMES[child.companion === "zaid" ? "nor" : "zaid"]}
                </button>
              </dd>
            </div>
          </dl>
          {family.children.length < MAX_CHILDREN && (
            <button type="button" className={styles.secondary} onClick={onAddChild}>
              إضافة طفل
            </button>
          )}
          {onSignOut && (
            <button type="button" className={styles.link} onClick={onSignOut}>
              {signedIn ? "تسجيل خروج" : "احفظوا التقدّم بحساب (رابط على الإيميل)"}
            </button>
          )}
          <button type="button" className={`${styles.link} ${d.delete}`} onClick={() => setDel(true)}>
            حذف كل البيانات
          </button>
        </section>
      </div>

      {sheet && (
        <SessionSheet
          nickname={child.nickname}
          minutes={child.sessionMinutes}
          onClose={() => setSheet(false)}
          onSave={(m) => {
            onSessionMinutes(child.id, m);
            setSheet(false);
          }}
        />
      )}
      {del && (
        <DeleteAccount
          signedIn={signedIn}
          onClose={() => setDel(false)}
          onDelete={async () => {
            const ok = await onDeleteAll();
            if (!ok) setDelError(true);
          }}
          failed={delError}
        />
      )}
    </ParentShell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className={d.stat}>
      <span className={d.statLabel}>{label}</span>
      <span className={d.statValue}>{value}</span>
    </div>
  );
}

function WordList({ words, kind }: { words: string[]; kind: "mastered" | "practice" | "new" }) {
  if (words.length === 0) return null;
  return (
    <ul className={d.words}>
      {words.map((w) => (
        <li key={w} data-kind={kind} lang="en" dir="ltr">
          {colorEn(w as Parameters<typeof colorEn>[0]).toLowerCase()}
        </li>
      ))}
    </ul>
  );
}
