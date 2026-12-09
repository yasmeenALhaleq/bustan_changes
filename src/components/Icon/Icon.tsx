/**
 * أيقونات صفحة "08 المكوّنات" بفيجما. الألوان من متغيرات التصميم.
 * الأيقونات زخرفية دايمًا (aria-hidden)؛ الزر نفسه بياخد aria-label.
 */
export type IconName = "replay" | "back" | "close" | "lock" | "check" | "star" | "parents" | "olive";

const P: Record<IconName, { box: number; body: React.ReactNode }> = {
  replay: {
    box: 40,
    body: (
      <>
        <path d="M6.67 15.83v8.34h5.83L20 30.83V9.17l-7.5 6.66H6.67Z" fill="var(--ink-900)" stroke="var(--ink-900)" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M25.83 15a7.4 7.4 0 0 1 0 10M30 10.83a13.4 13.4 0 0 1 0 18.34" stroke="var(--ink-900)" strokeWidth="3.33" strokeLinecap="round" />
      </>
    ),
  },
  back: { box: 32, body: <path d="M12 6.67 21.33 16 12 25.33" stroke="var(--ink-900)" strokeWidth="3.47" strokeLinecap="round" strokeLinejoin="round" /> },
  close: { box: 32, body: <path d="m8 8 16 16M24 8 8 24" stroke="var(--ink-900)" strokeWidth="3.47" strokeLinecap="round" /> },
  lock: {
    box: 40,
    body: (
      <>
        <path d="M13.33 18.33v-4.16a6.67 6.67 0 0 1 13.34 0v4.16" stroke="var(--earth-500)" strokeWidth="4" strokeLinecap="round" />
        <rect x="9.17" y="18.33" width="21.67" height="15.83" rx="5" fill="var(--earth-500)" />
        <circle cx="20" cy="25.83" r="2.67" fill="var(--paper-50)" />
      </>
    ),
  },
  check: { box: 40, body: <path d="m9.17 20.83 6.66 6.67 15-15" stroke="var(--paper-50)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /> },
  star: {
    box: 40,
    body: <path d="m20 5.83 4.33 8.84L34 16l-7 6.83 1.67 9.67L20 28l-8.67 4.5L13 22.83 6 16l9.67-1.33L20 5.83Z" fill="var(--sun-400)" stroke="var(--earth-500)" strokeWidth="2" strokeLinejoin="round" />,
  },
  parents: {
    box: 28,
    body: (
      <>
        <circle cx="10.5" cy="9.33" r="3.5" stroke="var(--ink-900)" strokeWidth="2.33" />
        <circle cx="19.25" cy="11.08" r="2.68" stroke="var(--ink-900)" strokeWidth="2.33" />
        <path d="M4.08 22.17c.7-3.97 3.27-6.07 6.42-6.07s5.72 2.1 6.42 6.07m0-5.6c3.03-.24 5.37 1.51 6.07 5.01" stroke="var(--ink-900)" strokeWidth="2.33" strokeLinecap="round" />
      </>
    ),
  },
  olive: {
    box: 40,
    body: (
      <>
        <path d="M20 5c-1.67 5-1.67 10 0 15" stroke="var(--olive-700)" strokeWidth="2.67" strokeLinecap="round" />
        <path d="M20 10c4.17-3.67 9.17-3.67 12.5-1.67-2.67 4.34-7.67 5-12.5 1.67Z" fill="var(--olive-500)" />
        <ellipse cx="20" cy="25.83" rx="7" ry="9.17" fill="var(--olive-500)" />
        <ellipse cx="17.67" cy="22.5" rx="2" ry="3" fill="var(--olive-200)" />
      </>
    ),
  },
};

export function Icon({ name, size = 32 }: { name: IconName; size?: number }) {
  const { box, body } = P[name];
  return (
    <svg width={size} height={size} viewBox={`0 0 ${box} ${box}`} fill="none" aria-hidden="true" focusable="false">
      {body}
    </svg>
  );
}
