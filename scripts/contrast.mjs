/**
 * WCAG AA text contrast for the visible Peykrun screens.
 * Run with the dev server up:
 *   NODE_PATH=/tmp/pw/node_modules node scripts/contrast.mjs
 * Uses system Chrome. Exits 1 when any normal text is under 4.5:1
 * or any large text is under 3:1. Disabled controls are skipped.
 */
import { pathToFileURL } from "node:url";

const chromium = await loadChromium();

async function loadChromium() {
  const specs = ["playwright-core", "/tmp/pw/node_modules/playwright-core/index.js"];
  for (const spec of specs) {
    try {
      const mod = await import(spec.startsWith("/") ? pathToFileURL(spec).href : spec);
      const chromium = mod.chromium || mod.default?.chromium;
      if (chromium) return chromium;
    } catch {
      /* try the next location */
    }
  }
  throw new Error("playwright-core bulunamadı. NODE ortamına kurun veya /tmp/pw içinde çalıştırın.");
}

const URL = process.env.CONTRAST_URL || "http://127.0.0.1:5173/";

function checker() {
  function lin(c) {
    c /= 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }
  function parseColor(input) {
    const m = String(input).match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const parts = m[1].split(",").map((p) => p.trim());
    return {
      r: Number(parts[0]),
      g: Number(parts[1]),
      b: Number(parts[2]),
      a: parts[3] === undefined ? 1 : Number(parts[3]),
    };
  }
  function lum({ r, g, b }) {
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  }
  function composite(fg, bg) {
    const a = fg.a;
    return {
      r: fg.r * a + bg.r * (1 - a),
      g: fg.g * a + bg.g * (1 - a),
      b: fg.b * a + bg.b * (1 - a),
      a: 1,
    };
  }
  const issues = [];
  for (const el of document.querySelectorAll("body *")) {
    if (el.closest("[disabled], [aria-disabled='true']")) continue;
    const style = getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) continue;
    const text = [...el.childNodes]
      .filter((n) => n.nodeType === 3)
      .map((n) => n.textContent || "")
      .join("")
      .replace(/\s+/g, " ")
      .trim();
    if (!text) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) continue;
    let fg = parseColor(style.color);
    if (!fg) continue;
    let opacity = 1;
    let bg = null;
    let node = el;
    while (node) {
      const s = getComputedStyle(node);
      opacity *= Number(s.opacity || 1);
      const c = parseColor(s.backgroundColor);
      if (!bg && c && c.a > 0) bg = c;
      if (bg && bg.a >= 0.99) break;
      node = node.parentElement;
    }
    const page = parseColor(getComputedStyle(document.body).backgroundColor) || { r: 255, g: 255, b: 255, a: 1 };
    if (!bg) bg = page;
    if (bg.a < 1) bg = composite(bg, page);
    fg = { ...fg, a: fg.a * opacity };
    const flat = fg.a >= 0.99 ? fg : composite(fg, bg);
    const contrast = (Math.max(lum(flat), lum(bg)) + 0.05) / (Math.min(lum(flat), lum(bg)) + 0.05);
    const size = parseFloat(style.fontSize);
    const weight = Number(style.fontWeight);
    const large = size >= 24 || (weight >= 700 && size >= 18.66);
    const need = large ? 3 : 4.5;
    if (contrast + 0.02 < need) {
      issues.push({ text: text.slice(0, 80), contrast: Math.round(contrast * 100) / 100, need, cls: String(el.className || el.tagName).slice(0, 60) });
    }
  }
  return issues;
}

async function fill(page) {
  await page.getByLabel(/Ad soyad/).fill("Ayşe Demir");
  await page.getByLabel(/^Yaş/).fill("34");
  await page.getByRole("button", { name: "İleri" }).click();
  await page.getByRole("radio", { name: /21K/ }).click();
  await page.getByRole("radio", { name: "Patika Trail" }).click();
  await page.getByLabel(/Senin yarış tarihin/).fill("2027-03-07");
  await page.getByRole("button", { name: "İleri" }).click();
  await page.getByRole("radio", { name: /2\+ yıl/ }).click();
  await page.locator("#haftalik-km").fill("40");
  await page.locator("#en-uzun-kosu").fill("18");
  await page.locator("#perf-km").fill("10");
  await page.locator("#perf-sure").fill("55:00");
  await page.getByRole("button", { name: "İleri" }).click();
  await page.getByRole("radio", { name: "4 gün" }).click();
  await page.getByRole("button", { name: "Programımı oluştur" }).click();
  await page.locator("#program").waitFor();
  await page.locator("details").evaluateAll((els) => els.forEach((el) => { el.open = true; }));
}

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

const summary = [];
for (const theme of ["dark", "light"]) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    colorScheme: theme,
  });
  const page = await context.newPage();
  await page.goto(URL, { waitUntil: "networkidle" });
  await page.evaluate((theme) => {
    localStorage.setItem("peykrun.tema", theme);
    localStorage.setItem(
      "peykrun_legal_consent",
      JSON.stringify({ version: "1.0", acceptedAt: "2026-12-11T12:00:00.000Z", health: true, kvkk: true }),
    );
  }, theme);
  await page.reload({ waitUntil: "networkidle" });
  const gate = await page.evaluate(checker);
  await fill(page);
  const home = await page.evaluate(checker);
  await page.goto(URL + "yasal", { waitUntil: "networkidle" });
  const yasal = await page.evaluate(checker);
  const issues = [...gate, ...home, ...yasal];
  summary.push({ theme, count: issues.length, sample: issues.slice(0, 12) });
  console.log(theme, issues.length);
  for (const item of issues.slice(0, 15)) console.log(" ", item.contrast, item.need, item.cls, item.text);
  await context.close();
}

await browser.close();
const failed = summary.some((row) => row.count > 0);
if (failed) process.exit(1);
console.log("contrast ok");
