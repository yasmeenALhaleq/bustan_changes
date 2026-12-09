import styles from "./SpeechBubble.module.css";

/** فقاعة كلام الرفيق. النص للأهل/للي بيقرا؛ الطفل بيسمعه. */
export function SpeechBubble({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={className ? `${styles.bubble} ${className}` : styles.bubble} aria-live="polite">
      {children}
    </p>
  );
}
