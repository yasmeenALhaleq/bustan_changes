# التسليم: من فيجما للكود ولـ GitHub

## فيجما

- **الملف:** https://www.figma.com/design/0CnInj6KYIM7OtQIvv7tOc
- **البروتوتايب (مسار الطفل):** https://www.figma.com/proto/0CnInj6KYIM7OtQIvv7tOc?node-id=29-3&starting-point-node-id=29%3A3
- **البروتوتايب (مسار الأهل):** https://www.figma.com/proto/0CnInj6KYIM7OtQIvv7tOc?node-id=30-163&starting-point-node-id=30%3A163
- كمان بتلاقيهم بصفحة "09 الشاشات" ← زر Present ← Flows.

### البروتوتايب: شو بيوصل لوين
**مسار الطفل** (بيبلش من K1):
- K1 ← "ألوان البستان" ← K2 ← "يلا نبدأ" ← K10 البالونات (بعد ٤ ثواني) ← K3 اسمع واختار.
- K3: البطاقة الصح ← K4 برافو (بعد ثانيتين) ← K6 خلّصت الدرس. أي بطاقة غلط ← K5 التلميح، ومنها الصح ← K4.
- K6: "عالبستان" ← K1، "كمان مرة" ← K2.
- K1: النجمة ← K8 دفتر الملصقات. زر الأهل ← P2.
- K12 و K9 "باي باي" ← P7. K13 "العب هون" ← K2. أزرار الرجوع والإغلاق ← K1.

**مسار الأهل** (بيبلش من P1):
- P1 "ابعتلي رابط الدخول" ← P6 (بعد ٣ ثواني كأنه فتح الرابط) ← P3 "احفظ وابدأ" ← P7.
- P7: سمسم ← K1، لولو ← K12 (خلص وقتها)، زر الأهل أو "طفل جديد" ← P2.
- P2: الرقم ٧ ← P4 (اختصار للبروتوتايب).
- P4: سطر الإعدادات ← P8، "حذف الحساب" ← P5، "إضافة طفل" ← P3.
- P5: "احذف الحساب" ← P1، "لا، رجّعني" ← P4. P8: "احفظ" و"إلغاء" ← P4.

### الشاشة ← الكود

| فيجما | الكود |
|---|---|
| الترحيب | `src/screens/Welcome` |
| K1 خريطة البستان | `src/screens/GardenMap` |
| K2 بداية الدرس + K10 البالونات | `src/screens/Balloons` |
| K3 / K4 / K5 اسمع واختار | `src/screens/ListenChoose` |
| K6 خلص الدرس | `src/screens/LessonComplete` |
| K8 دفتر الملصقات | `src/screens/StickerBook` |
| K12 خلص وقت اليوم، K13 الدرس مفتوح بشاشة تانية | `src/screens/TimeUp` |
| P1 الدخول، P6 افحص إيميلك | `src/screens/parents/Login.tsx` |
| P2 بوابة الأهل | `src/screens/parents/ParentGate.tsx` |
| P3 إضافة طفل | `src/screens/parents/AddChild.tsx` |
| P4 لوحة الأهل | `src/screens/parents/Dashboard.tsx` |
| P5 حذف الحساب | `src/screens/parents/DeleteAccount.tsx` |
| P7 مين بيلعب؟ | `src/screens/parents/WhoPlays.tsx` |
| P8 وقت الجلسة | `src/screens/parents/SessionSheet.tsx` |
| زيد ونور (صفحة 06) | `src/components/Character` + `src/characters/*.svg` |
| المتغيرات "بستان — ألوان مبدئية" | `src/styles/tokens.css` (نفس الأسماء) |

**لسا مش بالكود:** K7 اسحب ووصّل (بدها رسومات البيوت)، K11 أغنية البستان، K9 (صار K12 بداله)، ودرس "مرحبا".

## Supabase

- **المشروع:** `bustan` بمنظمة YasmeensWorld، الخطة المجانية، منطقة فرانكفورت (eu-central-1).
- **الجداول:** `children`، `events` (أحداث ما بتتعدّل)، `lesson_holds`، `deleted_ids`. RLS شغّالة على الكل.
- **الدوال:** `start_lesson` (حجز ذرّي)، `end_lesson`، `remaining_today`، `delete_account`.
- **الملفات:** `supabase/migrations/` و `supabase/tests/rls_and_holds.sql`.
- **المفتاح** بـ `src/server/config.ts` هو المفتاح العام (publishable). ما تحطي أبدًا مفتاح secret بالكود.

### خطوة لازم تعمليها إنتي بلوحة Supabase (مرة وحدة)
Authentication ← URL Configuration:
1. **Site URL:** `http://localhost:8443`
2. **Redirect URLs:** ضيفي `http://localhost:8443/**`، ورابط معاينة Figma Make، وبعد ما تنشري ضيفي رابط النشر.

بدون هاي الخطوة، رابط الدخول بيرجع على عنوان غلط.

**ملاحظة:** إيميل Supabase المجاني بيبعت عدد قليل من الرسائل بالساعة (تقريبًا رسالتين). للتجربة بيكفي. إذا جرّبتي كتير ورا بعض، استني شوي.

## GitHub و Figma Make

- **المستودع الأساسي:** `yasmeenALhaleq/Bustan`، مربوط بـ Figma Make. Claude ما بيرفع عليه.
- **مستودع التغييرات:** `yasmeenALhaleq/bustan_changes`. Claude بيرفع عليه بس الملفات اللي تغيّرت أو انضافت، بنفس مساراتها بالأساسي.
- ياسمين بتنقل الملفات من التغييرات للأساسي، فبيضل Figma Make متزامن.

### شو تغيّر عن قالب Figma Make
- `vite.config.ts` و `index.html` و `AGENTS.md` ما انلمسوا.
- الاختبارات بإعدادها لحالها: `vitest.config.ts`.
- مفاتيح Supabase بـ `src/server/config.ts`، لأن Figma Make بيتجاهل ملفات `.env`.
- اللغة والعنوان بـ `.figma/make/site.json` (Language: `ar`)، والاتجاه من اليمين لليسار بـ `src/main.tsx`.
- الستايل: CSS Modules زي ما هو، و Tailwind موجود جنبه. القواعد العامة بـ `src/index.css` جوّا `@layer base`.

### الأوامر (pnpm، زي Figma Make)
```bash
pnpm install
pnpm dev
pnpm run lint && pnpm run typecheck && pnpm test
pnpm run e2e
```

### بعد ما تنشري من Figma Make
ضيفي رابط النشر بـ Supabase: Authentication ← URL Configuration ← Redirect URLs (مثلًا `https://<الرابط>/**`).
