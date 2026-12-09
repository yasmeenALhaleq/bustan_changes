import norSvg from "../../characters/nor.svg?raw";
import zaidSvg from "../../characters/zaid.svg?raw";
import styles from "./Character.module.css";

export type CharacterName = "zaid" | "nor";

/** الحالة الحالية للشخصية: عادي، فرحان، بيفكّر */
export type CharacterMood = "idle" | "happy" | "thinking";

const ART: Record<CharacterName, string> = {
  zaid: zaidSvg,
  nor: norSvg,
};

const LABELS: Record<CharacterName, string> = {
  zaid: "زيد الأرنب",
  nor: "نور الغزال",
};

type Props = {
  name: CharacterName;
  mood?: CharacterMood;
  /** الشخصية بتحكي هلأ: التمّ بيتحرك */
  talking?: boolean;
  className?: string;
};

/**
 * الشخصية مرسومة بفيجما ومصدّرة SVG (شوفي scripts/prepare-svg.mjs).
 * الحركة كلها CSS على الطبقات حسب أسمائها (data-part)، بدون أي مكتبة.
 */
export function Character({ name, mood = "idle", talking = false, className }: Props) {
  return (
    <div
      className={className ? `${styles.frame} ${className}` : styles.frame}
      role="img"
      aria-label={LABELS[name]}
      data-character={name}
      data-mood={mood}
      data-talking={talking}
      // الملف من مشروعنا نفسه (مش من مستخدم)، فإدخاله مباشرة آمن.
      dangerouslySetInnerHTML={{ __html: ART[name] }}
    />
  );
}
