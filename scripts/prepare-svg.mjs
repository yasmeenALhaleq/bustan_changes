// يحوّل SVG مصدّر من Figma (مع "Include id attribute") لنسخة جاهزة للتحريك بالـ CSS:
// - أسماء الطبقات (head, torso, ...) بتصير data-part، عشان نقدر نعرض نفس الشخصية أكتر من مرة بالصفحة.
// - الـ ids العامة (Vector_12) وid الإطار بتنشال.
// الاستعمال: node scripts/prepare-svg.mjs design-exports/zaid.svg src/characters/zaid.svg
import { readFileSync, writeFileSync } from "node:fs";

const [input, output] = process.argv.slice(2);
if (!input || !output) {
  console.error("usage: node scripts/prepare-svg.mjs <input.svg> <output.svg>");
  process.exit(1);
}

let svg = readFileSync(input, "utf8");

// شيل id الإطار الخارجي (أول <g> جوا الـ svg) لأنه اسم الإطار بفيجما
svg = svg.replace(/(<svg[^>]*>\s*<g) id="[^"]*"/, "$1");
// شيل ids الأشكال العامة اللي فيجما بيسميها Vector
svg = svg.replace(/ id="Vector(?:_\d+)?"/g, "");
// الأسماء الباقية بتصير data-part
svg = svg.replace(/ id="([a-z][a-z0-9-]*)"/g, ' data-part="$1"');
// شيل العرض والطول الثابتين، الحجم بيتحدد من الـ CSS
svg = svg.replace(/<svg width="\d+" height="\d+"/, "<svg");
svg = svg.replace("<svg", '<svg aria-hidden="true" focusable="false"');

const leftover = svg.match(/ id="[^"]*"/g);
if (leftover) {
  console.warn("ids ما انحولت (أسماء بفيجما فيها حروف غير إنجليزية صغيرة أو شرطة):", leftover);
}

writeFileSync(output, svg);
const parts = [...svg.matchAll(/data-part="([^"]+)"/g)].map((m) => m[1]);
console.log(`✓ ${output} (${parts.length} parts): ${parts.join(", ")}`);
