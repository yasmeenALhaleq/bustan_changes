import styles from "./parents.module.css";

type Props = {
  title: string;
  /** زر بالهيدر (رجوع للأطفال مثلًا) */
  action?: { label: string; onClick: () => void };
  children: React.ReactNode;
};

/** هيكل شاشات الأهل: شريط زيتي فوق، والمحتوى تحت (P3، P4 بفيجما) */
export function ParentShell({ title, action, children }: Props) {
  return (
    <div className={styles.screen}>
      <header className={styles.header}>
        <h1>{title}</h1>
        <div className={styles.headerStart}>
          <span className={styles.brand}>بستان الزيتون · للأهل</span>
          {action && (
            <button type="button" className={styles.headerButton} onClick={action.onClick}>
              {action.label}
            </button>
          )}
        </div>
      </header>
      <main className={styles.body}>{children}</main>
    </div>
  );
}
