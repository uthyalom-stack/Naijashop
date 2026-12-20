import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const playwright = await import(process.env.PLAYWRIGHT_MODULE_PATH ?? "playwright");
const { chromium } = playwright.default ?? playwright;
const base = process.env.APP_URL ?? "http://127.0.0.1:3000";
const limit = Number(process.env.VISUAL_LIMIT ?? 0);
const onlyIndustry = process.env.VISUAL_INDUSTRY ?? "";
const outDir = process.env.VISUAL_OUT ?? "artifacts/visual-qa";
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
const consoleErrors = [];
page.on("console", message => { if (message.type() === "error") consoleErrors.push(message.text()); });
page.on("pageerror", error => consoleErrors.push(error.message));

const results = [];
let audited = 0;
try {
  await page.goto(`${base}/templates`, { waitUntil: "networkidle" });
  await page.getByText(/templates found/).waitFor({ timeout: 20000 });
  const industrySelect = page.locator(".ns-market-controls select").first();
  const industries = await industrySelect.locator("option").evaluateAll(options => options.map(option => option.value).filter(value => value && value !== "all"));
  for (const industry of industries) {
    if (onlyIndustry && industry !== onlyIndustry) continue;
    if (limit && audited >= limit) break;
    console.log(`visual-qa: industry ${industry}`);
    await industrySelect.selectOption(industry);
    await page.waitForFunction(() => document.querySelectorAll(".ns-template-card").length === 20, null, { timeout: 20000 });
    const cards = await page.locator(".ns-template-card").evaluateAll(nodes => nodes.map(node => ({
      id: node.getAttribute("data-template-id"),
      designKey: node.getAttribute("data-design-key"),
      artFamily: node.getAttribute("data-art-family"),
      artSignature: node.getAttribute("data-art-signature"),
      imageSet: node.getAttribute("data-image-set"),
      name: node.querySelector("h3")?.textContent?.trim() ?? "untitled",
    })));
    for (let index = 0; index < cards.length; index++) {
      if (limit && audited >= limit) break;
      const card = cards[index];
      await page.locator(".ns-template-card").nth(index).locator(".ns-art-preview").click();
      await page.waitForFunction(id => document.querySelector(".ns-preview-site")?.getAttribute("data-template-id") === id, card.id, { timeout: 10000 });
      const site = page.locator(".ns-preview-site");
      const preview = {
        industry,
        ...card,
        conversion: await site.getAttribute("data-conversion"),
        devices: {},
      };
      for (const [label, width, height] of [["desktop", 1440, 1100], ["tablet", 834, 1112], ["mobile", 390, 844]]) {
        if (label === "desktop") {
          await page.locator('button[aria-label="Desktop preview"]').click();
        } else if (label === "tablet") {
          await page.locator('button[aria-label="Tablet preview"]').click();
        } else {
          await page.locator('button[aria-label="390 by 844 mobile preview"]').click();
        }
        await page.waitForTimeout(250);
        await site.evaluate(element => {
          element.querySelectorAll("img").forEach(image => { image.loading = "eager"; });
        });
        await page.waitForTimeout(250);
        const metrics = await site.evaluate(element => {
          const images = [...element.querySelectorAll("img")];
          const broken = images.filter(image => image.complete && image.naturalWidth === 0).map(image => image.getAttribute("src"));
          return {
            width: Math.round(element.getBoundingClientRect().width),
            height: Math.round(element.getBoundingClientRect().height),
            scrollWidth: element.scrollWidth,
            clientWidth: element.clientWidth,
            images: images.length,
            broken,
            artFamily: element.getAttribute("data-art-family"),
            artSignature: element.getAttribute("data-art-signature"),
            imageSet: element.getAttribute("data-image-set"),
          };
        });
        if (metrics.scrollWidth > metrics.clientWidth + 2) throw new Error(`${card.name} overflows horizontally at ${label} (${metrics.scrollWidth}/${metrics.clientWidth})`);
        if (metrics.broken.length) throw new Error(`${card.name} has broken images at ${label}: ${metrics.broken.join(", ")}`);
        if (metrics.artFamily !== card.artFamily || metrics.imageSet !== card.imageSet) throw new Error(`${card.name} art direction does not match its card at ${label}`);
        const folder = join(outDir, industry);
        await mkdir(folder, { recursive: true });
        const screenshot = join(folder, `${card.designKey}-${label}.png`);
        await site.screenshot({ path: screenshot });
        preview.devices[label] = { ...metrics, screenshot };
        void width; void height;
      }
      await page.locator('button[aria-label="Close preview"]').click();
      await page.waitForFunction(() => !document.querySelector(".ns-preview-site"), null, { timeout: 10000 });
      results.push(preview);
      audited++;
      if (audited % 20 === 0) console.log(`visual-qa: ${audited} templates audited`);
    }
  }
  await writeFile(join(outDir, "manifest.json"), JSON.stringify({ base, audited, consoleErrors, results }, null, 2));
  console.log(`visual-qa: audited ${audited} templates; screenshots in ${outDir}`);
  if (consoleErrors.length) console.log(`visual-qa: ${consoleErrors.length} console errors captured`);
} finally {
  await browser.close();
}
