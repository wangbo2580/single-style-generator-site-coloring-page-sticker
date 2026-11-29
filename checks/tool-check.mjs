import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";

// Scratch core-flow check for the two tools; verify-live.mjs grows from this.
const BASE = "http://localhost:4173";
const REAL = ".cache/fixtures/test-photo.jpg";
const TINY = ".cache/fixtures/sample-photo.png";
const out = [];
const add = (n, ok, d) => { out.push({ name: n, ok, detail: d }); console.log(`${ok ? "PASS" : "FAIL"} ${n} — ${d}`); };
const setRange = (page, v) => page.evaluate((val) => {
  const r = document.querySelector(".compare input");
  Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set.call(r, val);
  r.dispatchEvent(new Event("input", { bubbles: true }));
}, v);

const browser = await chromium.launch();

async function photoRun(route, label, vp, shot, deep) {
  const page = await browser.newPage(vp);
  const errs = [];
  page.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
  page.on("pageerror", e => errs.push("pageerror: " + e.message));
  await page.goto(BASE + route, { waitUntil: "networkidle" });
  const card = page.locator('[data-tool="photo-to-coloring-page"]');
  const primary = card.locator("[data-primary]");
  add(`${label} primary not-ready`, (await primary.getAttribute("aria-disabled")) === "true", "empty input");
  const credit = (await card.locator("[data-shipsite-example-credit]").textContent()) || "";
  const creditHref = (await card.locator("[data-shipsite-example-credit] a").getAttribute("href")) || "";
  add(`${label} example credited CC0`, /commons\.wikimedia\.org/.test(creditHref) && /CC0/i.test(credit), credit.trim().slice(0, 60));
  await card.locator("[data-shipsite-example]").click();
  await page.waitForSelector('[data-tool="photo-to-coloring-page"][data-state="result"]', { timeout: 60000 });
  const exFrac = await page.evaluate(() => {
    const c = document.querySelector('[data-tool="photo-to-coloring-page"] canvas');
    const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let dark = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { n++; if (d[i] < 100 && d[i + 1] < 100 && d[i + 2] < 100) dark++; }
    return dark / n;
  });
  add(`${label} example one-press run`, exFrac > 0.004 && exFrac < 0.5, `dark ${(exFrac * 100).toFixed(1)}%`);
  await page.locator(".result-actions .quiet-link").click();
  await page.waitForSelector('[data-tool="photo-to-coloring-page"] .drop-zone', { state: "visible", timeout: 10000 });
  const t0 = Date.now();
  // aria-disabled=true is "not enabled" for Playwright actionability; a visitor's press still fires, so press the way a press fires:
  const [ch] = await Promise.all([page.waitForEvent("filechooser", { timeout: 8000 }), primary.evaluate((el) => el.click())]);
  await ch.setFiles(REAL);
  await page.waitForSelector('[data-tool="photo-to-coloring-page"] .has-photo', { timeout: 10000 });
  await primary.click();
  await page.waitForSelector('[data-tool="photo-to-coloring-page"][data-state="result"]', { timeout: 60000 });
  add(`${label} convert real photo`, (Date.now() - t0) / 1000 < 30, `${((Date.now() - t0) / 1000).toFixed(1)}s`);
  const frac = await page.evaluate(() => {
    const c = document.querySelector('[data-tool="photo-to-coloring-page"] canvas');
    const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let dark = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { n++; if (d[i] < 100 && d[i + 1] < 100 && d[i + 2] < 100) dark++; }
    return dark / n;
  });
  add(`${label} line art drawn`, frac > 0.004 && frac < 0.5, `dark ${(frac * 100).toFixed(1)}%`);
  if (vp.viewport.width >= 1200) {
    const fit = await page.evaluate(() => ["[data-primary]", ".result-canvas-wrap canvas", ".result-side"]
      .map(s => { const el = document.querySelector(s); return el ? `${s}:${Math.round(el.getBoundingClientRect().bottom)}` : `${s}:MISSING`; }).join(" "));
    const worst = Math.max(...fit.split(" ").map(f => parseInt(f.split(":")[1]) || 0));
    add(`${label} loop fits 900px`, worst <= 900 && !fit.includes("MISSING"), fit);
  }
  if (deep) {
    const [pngDl] = await Promise.all([page.waitForEvent("download"), page.locator(".result-actions button", { hasText: "PNG" }).click()]);
    const png = readFileSync(await pngDl.path());
    add("png download", png.subarray(0, 4).toString("latin1") === "\x89PNG" && png.length > 10000, `${(png.length / 1024).toFixed(0)}KB`);
    const [pdfDl] = await Promise.all([page.waitForEvent("download"), page.locator(".result-actions button", { hasText: "PDF" }).click()]);
    const pdf = readFileSync(await pdfDl.path());
    const head = pdf.subarray(0, 1600).toString("latin1");
    add("pdf A4", pdf.subarray(0, 4).toString("latin1") === "%PDF" && /MediaBox\s*\[\s*0 0 59[45]/.test(head),
      `${(pdf.length / 1024).toFixed(0)}KB ${( /MediaBox\s*\[\s*([^\]]+)\]/.exec(head) || [])[1] || ""}`);
    await setRange(page, 0);
    const clip0 = await page.evaluate(() => document.querySelector('[data-tool="photo-to-coloring-page"] canvas').style.clipPath);
    add("compare clips to photo", /100%/.test(clip0 || ""), `clip@0=${clip0}`);
    await setRange(page, 100);
    const o100 = (await page.locator(".compare output").textContent())?.trim();
    add("compare output reads", /art|100/i.test(o100 || ""), `@100="${o100}"`);
    const sel = page.locator(".tool-controls select");
    const cur = await sel.inputValue();
    const opts = await sel.locator("option").evaluateAll((os) => os.map((o) => o.value));
    const next = opts.find((v) => v !== cur) ?? cur;
    await sel.selectOption(next);
    await page.waitForFunction(() => document.querySelector('[data-tool="photo-to-coloring-page"]').dataset.state === "working", null, { timeout: 15000 });
    await page.waitForFunction(() => document.querySelector('[data-tool="photo-to-coloring-page"]').dataset.state === "result", null, { timeout: 60000 });
    add("style change re-runs", true, `${cur} -> ${next} -> working -> result`);
    await page.locator(".result-actions .quiet-link").click();
    await page.waitForSelector('[data-tool="photo-to-coloring-page"] .drop-zone', { state: "visible", timeout: 5000 });
    add("start over", true, "drop zone back");
    const [c2] = await Promise.all([page.waitForEvent("filechooser"), primary.evaluate((el) => el.click())]);
    await c2.setFiles(TINY);
    await page.waitForSelector('[data-tool="photo-to-coloring-page"] .has-photo', { timeout: 6000 });
    await primary.click();
    await page.waitForSelector('[data-tool="photo-to-coloring-page"][data-state="result"]', { timeout: 30000 });
    const [tDl] = await Promise.all([page.waitForEvent("download"), page.locator(".result-actions button", { hasText: "PNG" }).click()]);
    const tiny = readFileSync(await tDl.path());
    add("1x1 acceptance sample", tiny.subarray(0, 4).toString("latin1") === "\x89PNG" && tiny.length >= 10000, `PNG ${(tiny.length / 1024).toFixed(1)}KB`);
  }
  if (shot) await page.screenshot({ path: shot, type: "jpeg", quality: 70 });
  add(`${label} console clean`, errs.length === 0, errs.slice(0, 3).join(" / ") || "none");
  add(`${label} no overflow`, (await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, "scrollWidth<=innerWidth");
  await page.close();
}
await photoRun("/photo-to-coloring-page/", "desktop/photo", { viewport: { width: 1440, height: 900 } }, "shots/photo-done.jpg", true);
await photoRun("/", "desktop/home", { viewport: { width: 1440, height: 900 } }, "shots/home-done.jpg", false);
await photoRun("/", "phone/home", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, "shots/home-done-phone.jpg", false);

{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await page.goto(BASE + "/photo-to-coloring-page/", { waitUntil: "networkidle" });
  const card = page.locator('[data-tool="photo-to-coloring-page"]');
  const [ch] = await Promise.all([page.waitForEvent("filechooser"), card.locator("[data-primary]").evaluate((el) => el.click())]);
  await ch.setFiles(REAL);
  await page.waitForSelector('[data-tool="photo-to-coloring-page"] .has-photo', { timeout: 10000 });
  await card.locator("[data-primary]").click();
  await page.waitForSelector('[data-tool="photo-to-coloring-page"][data-state="result"]', { timeout: 60000 });
  const r = await page.evaluate(() => {
    const b = document.querySelector('[data-tool="photo-to-coloring-page"] .result-canvas-wrap').getBoundingClientRect();
    return { top: Math.round(b.top), width: Math.round(b.width), inner: window.innerHeight };
  });
  add("phone result starts on screen", r.top < r.inner && r.top > 0 && r.width <= 390, `top=${r.top} w=${r.width} inner=${r.inner}`);
  await page.screenshot({ path: "shots/photo-done-phone.jpg", type: "jpeg", quality: 70 });
  await page.close();
}

{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(BASE + "/text-to-coloring-page/", { waitUntil: "networkidle" });
  const card = page.locator('[data-tool="text-to-coloring-page"]');
  const primary = card.locator("[data-primary]");
  add("text not-ready empty", (await primary.getAttribute("aria-disabled")) === "true", "empty input");
  await card.locator('[data-tool-input="description"]').fill("A friendly robot teaching a class of children about the planets, thick outlines, full page scene");
  add("text primary ready", (await primary.getAttribute("aria-disabled")) === null, "text filled");
  await primary.click();
  await page.waitForSelector('[data-tool="text-to-coloring-page"] .tool-notice', { timeout: 15000 });
  const notice = page.locator('[data-tool="text-to-coloring-page"] .tool-notice');
  const txt = ((await notice.textContent()) || "").replace(/\s+/g, " ");
  add("text honest state visible", (await notice.isVisible()) && txt.length > 20, txt.slice(0, 100));
  const st = await page.getAttribute('[data-tool="text-to-coloring-page"]', "data-state");
  add("honest state, no fake success", st !== "done", `state=${st ?? "none"}`);
  await page.screenshot({ path: "shots/text-notice.jpg", type: "jpeg", quality: 70 });
  await page.close();
}

await browser.close();
writeFileSync(".cache/tool-check-result.json", JSON.stringify(out, null, 1));
const fails = out.filter(r => !r.ok);
console.log(fails.length ? `FAILURES: ${fails.map(f => f.name).join(", ")}` : "ALL PASS");
process.exit(fails.length ? 1 : 0);
