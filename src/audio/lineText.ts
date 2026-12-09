import type { Line } from "./speech";

/** نص الجملة للفقاعة */
export const lineText = (line: Line) => line.segments.map((s) => s.text).join(" ");
