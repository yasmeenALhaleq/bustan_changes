const fmt = new Intl.NumberFormat("ar-u-nu-arab");

/** أرقام عربية (٠١٢٣) زي التصميم */
export const arNum = (n: number) => fmt.format(n);

/** «دقيقة» بالعدد الصح: دقيقة، دقيقتين، ٣–١٠ دقايق، وبعدها دقيقة */
export function minutes(n: number): string {
  if (n === 1) return "دقيقة";
  if (n === 2) return "دقيقتين";
  if (n >= 3 && n <= 10) return `${arNum(n)} دقايق`;
  return `${arNum(n)} دقيقة`;
}
