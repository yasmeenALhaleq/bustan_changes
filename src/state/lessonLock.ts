/**
 * درس واحد مفتوح للطفل بنفس الوقت (K13): قفل Web Locks باسم الطفل.
 * بيشتغل بين التبويبات والشاشات بنفس المتصفح على نفس الجهاز.
 * إذا المتصفح ما بيدعمه، منكمّل بدون قفل.
 */
export function acquireLesson(childId: string, steal: boolean, onLost: () => void): Promise<(() => void) | null> {
  const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
  if (!locks) return Promise.resolve(() => {});
  return new Promise((resolve) => {
    let release: () => void = () => {};
    const held = new Promise<void>((r) => (release = r));
    locks
      .request(`bustan-lesson-${childId}`, steal ? { steal: true } : { ifAvailable: true }, async (lock) => {
        if (!lock) {
          resolve(null);
          return;
        }
        resolve(() => release());
        await held;
      })
      // لما شاشة تانية «تسرق» القفل، الطلب هون بيترفض بـ AbortError
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === "AbortError") onLost();
      });
  });
}
