import { type Page, expect, test } from "@playwright/test";

/** عيلة فيها طفل واحد، محفوظة قبل ما الصفحة تفتح */
async function seed(page: Page, companion: "zaid" | "nor" = "zaid") {
  const family = {
    children: [{ id: "k1", nickname: "سوسو", age: "kg2", companion, sessionMinutes: 10 }],
    data: { k1: { completed: ["hello"], stickers: 1, words: {}, usage: {} } },
  };
  await page.goto("/");
  await page.evaluate((f) => {
    localStorage.setItem("bustan.family.v2", f);
    localStorage.setItem("bustan.mode", "local");
  }, JSON.stringify(family));
}

/** بيفتح التطبيق وبيختار «سوسو» من «مين بيلعب؟» */
async function start(page: Page, companion: "zaid" | "nor" = "zaid") {
  await seed(page, companion);
  await page.reload();
  await page.getByRole("button", { name: /سوسو/ }).click();
}

/** أسماء الحركات الشغالة جوا عنصر (CSS Modules بيضيف لاحقة للأسماء، فبنقارن الاسم الأصلي) */
const running = (el: Element) =>
  el.getAnimations({ subtree: true }).map((a) => (a as CSSAnimation).animationName.match(/[a-z][a-z-]*/)?.[0]);

test("شاشة الترحيب تفتح وزيد ينرسم ويتحرك", async ({ page }) => {
  await start(page);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { name: "أهلًا! أنا زيد" })).toBeVisible();

  const zaid = page.getByRole("img", { name: "زيد الأرنب" });
  await expect(zaid).toBeVisible();
  for (const part of ["torso", "head", "folded-ear", "left-eye", "right-eye"]) {
    await expect(zaid.locator(`[data-part="${part}"]`)).toHaveCount(1);
  }
  // الوجوه التانية مخفية بالحالة العادية
  await expect(zaid.locator('[data-part="happy-eyes"]')).toBeHidden();
  await expect(zaid.locator('[data-part="think-paw"]')).toBeHidden();
  expect(await zaid.evaluate(running)).toEqual(expect.arrayContaining(["breathe", "rise", "ear-sway", "blink"]));
});

test("يلا نبدأ: زيد بيفرح وبيحكي، وبعدين الخريطة، وبعدين درس الألوان", async ({ page }) => {
  await start(page);
  const zaid = page.getByRole("img", { name: "زيد الأرنب" });
  await page.getByRole("button", { name: "يلا نبدأ" }).click();

  await expect(zaid).toHaveAttribute("data-mood", "happy");
  await expect(zaid).toHaveAttribute("data-talking", "true");
  await expect(zaid.locator('[data-part="happy-eyes"]')).toBeVisible();
  expect(await zaid.evaluate(running)).toEqual(expect.arrayContaining(["hop", "talk"]));

  // الخريطة
  await expect(page.getByRole("heading", { name: "بستان الزيتون" })).toBeVisible({ timeout: 8000 });
  await expect(page.getByRole("button", { name: "مرحبا، خلص" })).toBeVisible();
  await expect(page.getByRole("button", { name: "حيوانات البستان، مسكّر" })).toBeVisible();

  // الدرس، الخطوة الأولى: البالونات
  await page.getByRole("button", { name: "ألوان البستان" }).click({ force: true });
  for (const c of ["Red", "Yellow", "Green", "Blue", "Orange"]) {
    await page.getByRole("button", { name: c, exact: true }).click({ force: true });
  }
  await expect(page.getByLabel("لمست 5 من 5")).toBeVisible();
  await page.getByRole("button", { name: "يلا نلعب" }).click({ force: true });

  // الخطوة التانية: اسمع واختار
  await expect(page.getByLabel("سؤال 1 من 5")).toBeVisible();
  await page.getByRole("button", { name: "Blue" }).click();
  await expect(page.getByRole("button", { name: "Blue" })).toHaveAttribute("data-state", "tried");
  await expect(page.getByRole("img", { name: "زيد الأرنب" })).toHaveAttribute("data-mood", "thinking");
});

test("نور تنرسم وتتحرك لما نختارها رفيق", async ({ page }) => {
  await start(page, "nor");
  await expect(page.getByRole("heading", { name: "أهلًا! أنا نور" })).toBeVisible();
  const nor = page.getByRole("img", { name: "نور الغزال" });
  await expect(nor).toBeVisible();
  expect(await nor.evaluate(running)).toEqual(
    expect.arrayContaining(["breathe", "rise", "ear-sway-left", "ear-sway-right", "tail-wag", "blink"]),
  );
  await expect(nor.locator('[data-part="cheeks"]')).toBeVisible();
  await expect(nor.locator('[data-part="think-hoof"]')).toBeHidden();
});

test("مع تقليل الحركة، زيد ثابت", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await start(page);
  const zaid = page.getByRole("img", { name: "زيد الأرنب" });
  await expect(zaid).toBeVisible();
  expect(await zaid.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  await context.close();
});

test("دفتر الملصقات بيفتح من الخريطة", async ({ page }) => {
  await start(page);
  await page.getByRole("button", { name: "يلا نبدأ" }).click();
  await page.getByRole("button", { name: /ملصقاتي/ }).click({ force: true, timeout: 8000 });
  await expect(page.getByRole("heading", { name: "ملصقاتي" })).toBeVisible();
  await expect(page.getByLabel("عندك ١ من ١٠ ملصقات")).toBeVisible();
  await page.getByRole("button", { name: "رجوع عالبستان" }).click();
  await expect(page.getByRole("heading", { name: "بستان الزيتون" })).toBeVisible();
});

test("دخول الأهل: إيميل ناقص ما بينبعت", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "أهلًا بالأهل" })).toBeVisible();
  await page.getByLabel("الإيميل").fill("sara@");
  await page.getByRole("button", { name: "ابعتلي رابط الدخول" }).click();
  await expect(page.getByText("اكتب إيميل كامل")).toBeVisible();
  await expect(page.getByLabel("الإيميل")).toBeFocused();
});

test("أول مرة: الأهل بيضيفوا طفل، وبوابة الأهل بتفتح لوحة الأهل", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /جرّبي بدون حساب/ }).click();
  await expect(page.getByRole("heading", { name: "أهلًا بالأهل! ضيفوا أول طفل" })).toBeVisible();
  await page.getByLabel("اسم الدلع").fill("سوسو");
  await page.getByRole("radio", { name: "نور" }).click();
  await page.getByRole("button", { name: "احفظ وابدأ" }).click();
  await expect(page.getByRole("heading", { name: "مين بيلعب؟" })).toBeVisible();

  // البوابة: منقرا الأرقام من الجملة ومنضغطها
  await page.getByRole("button", { name: "للأهل", exact: true }).click();
  const prompt = await page.getByText(/اضغط الأرقام/).textContent();
  for (const w of prompt!.split(":")[1].split("،").map((x) => x.trim())) {
    await page.getByRole("button", { name: w, exact: true }).click();
  }
  await expect(page.getByRole("heading", { name: "سوسو · KG2" })).toBeVisible();
  await expect(page.getByText("١ من ٥")).toBeVisible();

  // وقت الجلسة
  await page.getByRole("button", { name: "تعديل" }).click();
  await page.getByRole("radio", { name: "١٥ دقيقة" }).click();
  await page.getByRole("button", { name: "احفظ", exact: true }).click();
  await expect(page.getByText("١٥ دقيقة باليوم")).toBeVisible();

  // الحذف بيرجّعنا لأول مرة
  await page.getByRole("button", { name: "حذف كل البيانات" }).click();
  await page.getByLabel(/للتأكيد/).fill("احذف");
  await page.getByRole("button", { name: "احذف كل البيانات" }).click();
  await expect(page.getByRole("heading", { name: "أهلًا بالأهل! ضيفوا أول طفل" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("bustan.family.v2"))).not.toContain("سوسو");
});

test("الدرس ما بينفتح بشاشتين بنفس الوقت", async ({ context }) => {
  const a = await context.newPage();
  await start(a);
  await a.getByRole("button", { name: "يلا نبدأ" }).click();
  await a.getByRole("button", { name: "ألوان البستان" }).click({ force: true, timeout: 8000 });
  await expect(a.getByRole("button", { name: "Red", exact: true })).toBeVisible();

  const b = await context.newPage();
  await b.goto("/");
  await b.getByRole("button", { name: /سوسو/ }).click();
  await b.getByRole("button", { name: "يلا نبدأ" }).click();
  await b.getByRole("button", { name: "ألوان البستان" }).click({ force: true, timeout: 8000 });
  await expect(b.getByRole("heading", { name: "الدرس مفتوح بشاشة تانية" })).toBeVisible();

  // «العب هون» بيسرق الدرس، والشاشة الأولى بتعرف
  await b.getByRole("button", { name: "العب هون" }).click();
  await expect(b.getByRole("button", { name: "Red", exact: true })).toBeVisible();
  await expect(a.getByRole("heading", { name: "الدرس مفتوح بشاشة تانية" })).toBeVisible();
});
