import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
const playwright = await import(process.env.PLAYWRIGHT_MODULE_PATH ?? "playwright");
const { chromium } = playwright.default ?? playwright;

const messages = [];
const mailServer = createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/messages") {
    res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify(messages)); return;
  }
  if (req.method === "POST" && req.url === "/emails") {
    let body = ""; for await (const chunk of req) body += chunk;
    messages.push(JSON.parse(body));
    res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify({ id: `e2e-${messages.length}` })); return;
  }
  res.writeHead(404); res.end();
});
await new Promise(resolve => mailServer.listen(4010, "127.0.0.1", resolve));
const app = spawn(process.execPath, ["dist/index.js"], {
  env: {
    ...process.env,
    NODE_ENV: "production",
    PORT: "3000",
    HOST: "127.0.0.1",
    APP_URL: "http://127.0.0.1:3000",
    SESSION_SECRET: "naijashop-phase-one-e2e-session-secret-32-chars-minimum",
    AUTH_RATE_LIMIT_MAX_ATTEMPTS: "200",
    RESEND_API_KEY: "e2e-resend-key",
    RESEND_FROM_EMAIL: "NaijaShop E2E <test@example.test>",
    RESEND_API_URL: "http://127.0.0.1:4010/emails",
    SUPER_ADMIN_EMAIL: "admin@test.invalid",
  },
  stdio: "inherit",
});
let browser;
let activePage;
const seenConsoleErrors = new Set();
const logConsoleError = message => {
  const text = message.text().slice(0, 300);
  if (seenConsoleErrors.has(text)) return;
  seenConsoleErrors.add(text);
  console.error("CONSOLE ERROR", text);
};
try {
  let healthy = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    try { const response = await fetch("http://127.0.0.1:3000/api/health"); if (response.ok) { healthy = true; break; } } catch {}
    await delay(500);
  }
  assert.equal(healthy, true, "NaijaShop server did not become healthy");
  browser = await chromium.launch({ headless: true });
  let page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  activePage = page;
  page.on("pageerror", error => console.error("PAGE ERROR", error.message));
  const openSection = async (targetPage, name) => { await targetPage.getByRole("button", { name, exact: true }).click(); };
  await page.goto("http://127.0.0.1:3000/register");
  await page.getByLabel("Your name").fill("Phase One Tester");
  await page.getByLabel("Email address").fill("phase-one-e2e@example.test");
  await page.getByLabel("Password").fill("NaijaShop-E2E-Strong-Password-2026");
  await page.getByRole("button", { name: /Create account/ }).click();
  await page.getByText(/account has been created/i).waitFor({ timeout: 15000 });
  let email = messages.at(-1)?.text ?? "";
  let verifyUrl = email.match(/http:\/\/127\.0\.0\.1:3000\/api\/auth\/verify-email\?token=[a-f0-9]{64}/)?.[0];
  assert.ok(verifyUrl, "Registration verification email was not captured");
  await page.goto(verifyUrl);
  await page.getByText(/verified/i).waitFor({ timeout: 10000 });
  await page.goto("http://127.0.0.1:3000/login");
  await page.getByLabel("Email address").fill("phase-one-e2e@example.test");
  await page.getByLabel("Password").fill("NaijaShop-E2E-Strong-Password-2026");
  await page.getByRole("button", { name: /Log in/ }).click();
  await page.waitForURL("**/merchant", { timeout: 15000 });

  await page.goto("http://127.0.0.1:3000/onboarding");
  const draftSaveResponse = page.waitForResponse(response => response.url().includes("onboarding.saveDraft"), { timeout: 15000 });
  await page.getByLabel("What should we call your business?").fill("Phase One Demo Store");
  await page.getByLabel("Your business email address").fill("store@example.test");
  await page.getByLabel("Business phone number").fill("+2348012345678");
  await page.getByLabel("Business street address").fill("12 Test Street");
  await page.getByLabel("City").fill("Ikeja");
  await page.getByLabel("State").fill("Lagos");
  const savedDraftResponse = await draftSaveResponse;
  assert.equal(savedDraftResponse.ok(), true, "Onboarding draft API did not save successfully");
  await delay(500);
  await page.close();
  const freshDeviceContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  page = await freshDeviceContext.newPage();
  activePage = page;
  page.on("pageerror", error => console.error("PAGE ERROR", error.message));
  page.on("console", message => { if (message.type() === "error") logConsoleError(message); });
  await page.goto("http://127.0.0.1:3000/login");
  await page.getByLabel("Email address").fill("phase-one-e2e@example.test");
  await page.getByLabel("Password").fill("NaijaShop-E2E-Strong-Password-2026");
  await page.getByRole("button", { name: /Log in/ }).click();
  await page.waitForURL("**/merchant", { timeout: 15000 });
  await page.goto("http://127.0.0.1:3000/onboarding");
  await page.waitForFunction(() => [...document.querySelectorAll("input")].some(input => input.value === "Phase One Demo Store"), null, { timeout: 15000 });
  assert.equal(await page.getByLabel("What should we call your business?").inputValue(), "Phase One Demo Store", "Server-backed onboarding draft did not restore on a fresh device");
  await page.getByRole("button", { name: /Create my workspace/ }).click();
  await page.getByText(/business profile has been saved/i).waitFor({ timeout: 15000 });
  await page.getByRole("button", { name: /Open my workspace/ }).click();
  await page.waitForURL("**/merchant", { timeout: 15000 });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByText("Welcome back.").waitFor({ timeout: 10000 });

  await page.goto("http://127.0.0.1:3000/onboarding");
  await page.getByLabel("What should we call your business?").fill("Second Workspace");
  await page.getByLabel("Your business email address").fill("second-workspace@example.test");
  await page.getByLabel("Business phone number").fill("+2348012345679");
  await page.getByLabel("Business street address").fill("14 Second Test Street");
  await page.getByLabel("City").fill("Ikeja");
  await page.getByLabel("State").fill("Lagos");
  await page.getByRole("button", { name: /Create my workspace/ }).click();
  await page.getByText(/business profile has been saved/i).waitFor({ timeout: 15000 });
  await page.getByRole("button", { name: /Open my workspace/ }).click();
  await page.waitForURL("**/merchant", { timeout: 15000 });
  const switcher = page.locator(".business-switcher");
  await switcher.waitFor();
  await switcher.selectOption({ label: "Phase One Demo Store" });
  assert.equal((await switcher.locator("option:checked").textContent())?.trim(), "Phase One Demo Store", "Business workspace switcher did not select the first business");

  await openSection(page, "Account");
  await page.getByLabel("Current password to enable MFA").fill("NaijaShop-E2E-Strong-Password-2026");
  await page.getByRole("button", { name: /Set up authenticator/ }).click();
  await page.getByText(/Add this key manually in your authenticator app/).waitFor();
  const bodyText = await page.locator("body").innerText();
  const secret = bodyText.match(/authenticator app:\s*([A-Z2-7]{16,})/)?.[1];
  assert.ok(secret, "Authenticator secret was not displayed during enrollment");
  const base32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0, buffer = 0; const keyBytes = [];
  for (const char of secret) { buffer = (buffer << 5) | base32.indexOf(char); bits += 5; if (bits >= 8) { keyBytes.push((buffer >>> (bits - 8)) & 255); bits -= 8; } }
  const totp = () => {
    const counter = Buffer.alloc(8); counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
    const digest = createHmac("sha1", Buffer.from(keyBytes)).update(counter).digest();
    const offset = digest[digest.length - 1] & 15;
    const binary = ((digest[offset] & 127) << 24) | ((digest[offset + 1] & 255) << 16) | ((digest[offset + 2] & 255) << 8) | (digest[offset + 3] & 255);
    return String(binary % 1000000).padStart(6, "0");
  };
  await page.getByLabel("6-digit authenticator code").fill(totp());
  await page.getByRole("button", { name: /Confirm and enable MFA/ }).click();
  await page.getByText(/Save these recovery codes now/).waitFor({ timeout: 10000 });
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: /Sign out of all devices/ }).click();
  await page.waitForURL("**/login", { timeout: 10000 });
  await page.getByLabel("Email address").fill("phase-one-e2e@example.test");
  await page.getByLabel("Password").fill("NaijaShop-E2E-Strong-Password-2026");
  await page.getByRole("button", { name: /Log in/ }).click();
  await page.getByLabel("Authenticator or recovery code").waitFor({ timeout: 10000 });
  await page.getByLabel("Authenticator or recovery code").fill(totp());
  await page.getByRole("button", { name: /Verify and log in/ }).click();
  await page.waitForURL("**/merchant", { timeout: 15000 });
  await page.getByText("Welcome back.").waitFor({ timeout: 10000 });

  await openSection(page, "Team");
  await page.getByLabel("Email address").fill("phase-one-teammate@example.test");
  await page.getByRole("button", { name: /Send invitation/ }).click();
  await page.getByText(/invitation sent/i).waitFor({ timeout: 15000 });
  email = messages.at(-1)?.text ?? "";
  const inviteUrl = email.match(/http:\/\/127\.0\.0\.1:3000\/register\?invite=[a-f0-9]{64}/)?.[0];
  assert.ok(inviteUrl, "Workspace invitation email was not captured");
  const teammate = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await teammate.goto(inviteUrl);
  await teammate.getByLabel("Your name").fill("Phase One Teammate");
  await teammate.getByLabel("Email address").fill("phase-one-teammate@example.test");
  await teammate.getByLabel("Password").fill("NaijaShop-Teammate-Strong-Password-2026");
  await teammate.getByRole("button", { name: /Create account/ }).click();
  await teammate.getByText(/account has been created/i).waitFor({ timeout: 15000 });
  email = messages.at(-1)?.text ?? "";
  const teammateVerifyUrl = email.split(" ").find(part => part.startsWith("http://127.0.0.1:3000/api/auth/verify-email?"))?.replace(/[.,]+$/, "");
  assert.ok(teammateVerifyUrl, "Team member verification email was not captured");
  await teammate.goto(teammateVerifyUrl);
  await teammate.getByLabel("Email address").fill("phase-one-teammate@example.test");
  await teammate.getByLabel("Password").fill("NaijaShop-Teammate-Strong-Password-2026");
  await teammate.getByRole("button", { name: /Log in/ }).click();
  try { await teammate.waitForFunction(() => window.location.pathname === "/merchant" && !window.location.search.includes("invite"), { timeout: 15000 }); } catch { const reason = await teammate.locator("[role=alert]").textContent().catch(() => "no invitation error shown"); throw new Error("Invitation acceptance did not complete: " + reason); }
  await teammate.getByRole("heading", { name: /Bring your team into the business/ }).waitFor({ timeout: 15000 });
  await teammate.getByText("phase-one-teammate@example.test").waitFor({ timeout: 15000 });
  await teammate.close();

  await page.getByRole("button", { name: "Account" }).click();
  await page.getByLabel("New email address").fill("phase-one-new-email@example.test");
  await page.getByLabel("Current password").first().fill("NaijaShop-E2E-Strong-Password-2026");
  await page.getByRole("button", { name: /Send verification link/ }).click();
  await page.getByText(/confirmation link has been sent/i).first().waitFor({ timeout: 10000 });
  email = messages.at(-1)?.text ?? "";
  const emailChangeUrl = email.match(/http:\/\/127\.0\.0\.1:3000\/api\/auth\/confirm-email-change\?token=[a-f0-9]{64}/)?.[0];
  assert.ok(emailChangeUrl, "Email-change confirmation email was not captured");
  await page.goto(emailChangeUrl);
  await page.waitForURL("**/login?email-change=success", { timeout: 10000 });
  await page.getByLabel("Email address").fill("phase-one-new-email@example.test");
  await page.getByLabel("Password").fill("NaijaShop-E2E-Strong-Password-2026");
  await page.getByRole("button", { name: /Log in/ }).click();
  await page.getByLabel("Authenticator or recovery code").waitFor({ timeout: 10000 });
  await page.getByLabel("Authenticator or recovery code").fill(totp());
  await page.getByRole("button", { name: /Verify and log in/ }).click();
  await page.waitForURL("**/merchant", { timeout: 15000 });

  await page.goto("http://127.0.0.1:3000/forgot-password");
  await page.getByLabel("Email address").fill("phase-one-new-email@example.test");
  await page.getByRole("button", { name: /Send reset link/ }).click();
  await page.getByText(/reset instructions will be sent/i).waitFor({ timeout: 10000 });
  email = messages.at(-1)?.text ?? "";
  const resetUrl = email.match(/http:\/\/127\.0\.0\.1:3000\/reset-password\?token=[a-f0-9]{64}/)?.[0];
  assert.ok(resetUrl, "Password reset email was not captured");
  await page.goto(resetUrl);
  await page.getByLabel("New password").fill("NaijaShop-E2E-Updated-Password-2026");
  await page.getByLabel("Confirm password").fill("NaijaShop-E2E-Updated-Password-2026");
  await page.getByRole("button", { name: /Reset password/ }).click();
  await page.getByText(/password has been reset/i).waitFor({ timeout: 10000 });
  await page.goto("http://127.0.0.1:3000/login");
  await page.getByLabel("Email address").fill("phase-one-new-email@example.test");
  await page.getByLabel("Password").fill("NaijaShop-E2E-Updated-Password-2026");
  await page.getByRole("button", { name: /Log in/ }).click();
  await page.getByLabel("Authenticator or recovery code").waitFor({ timeout: 10000 });
  await page.getByLabel("Authenticator or recovery code").fill(totp());
  await page.getByRole("button", { name: /Verify and log in/ }).click();
  await page.waitForURL("**/merchant", { timeout: 15000 });

  await page.goto("http://127.0.0.1:3000/templates");
  await page.getByRole("button", { name: "Workspace", exact: true }).waitFor({ timeout: 15000 });
  await page.getByText(/Browse 2,120 published designs across 106 business industries/).waitFor({ timeout: 15000 });
  await page.getByText("RECENTLY ADDED", { exact: true }).waitFor({ timeout: 10000 });
  const firstIndustryGroup = page.locator(".ns-industry-group").first();
  await firstIndustryGroup.waitFor({ timeout: 10000 });
  await firstIndustryGroup.getByRole("button").first().click();
  await page.getByText(/templates found/).waitFor({ timeout: 10000 });
  await page.getByRole("button", { name: /All industries/ }).click();
  await page.getByText(/2,120 templates found/).waitFor({ timeout: 10000 });
  await page.getByRole("button", { name: /Preview design/ }).first().click();
  await page.getByRole("button", { name: "Fullscreen preview" }).click();
  await page.locator(".ns-preview-dialog.preview-fullscreen").waitFor({ timeout: 10000 });
  await page.getByRole("button", { name: "Exit fullscreen preview" }).click();
  await page.getByRole("button", { name: "Preview page Shop" }).click();
  await page.locator(".ns-preview-pages button.active").filter({ hasText: "Shop" }).waitFor({ timeout: 10000 });
  await page.getByRole("button", { name: "390 by 844 mobile preview" }).click();
  await page.getByText("390 × 844").first().waitFor({ timeout: 10000 });
  await page.getByRole("button", { name: "Close preview" }).click();
  await page.locator(".ns-market-controls select").first().selectOption("fashion");
  await page.getByText(/20 templates found/).waitFor({ timeout: 10000 });
  await page.getByText("RELATED CATEGORIES", { exact: true }).waitFor({ timeout: 10000 });
  const marketSelects = page.locator(".ns-market-controls select");
  await marketSelects.nth(3).selectOption("Luxury");
  await page.getByText("1 templates found").waitFor({ timeout: 10000 });
  await marketSelects.nth(3).selectOption("all");
  await marketSelects.nth(4).selectOption("Booking-focused");
  await page.getByText("2 templates found").waitFor({ timeout: 10000 });
  await marketSelects.nth(4).selectOption("all");
  await marketSelects.nth(7).selectOption("popular");
  assert.equal(await marketSelects.nth(7).inputValue(), "popular", "Popularity sorting option did not apply");
  await marketSelects.nth(7).selectOption("relevance");
  assert.equal(await marketSelects.nth(7).inputValue(), "relevance", "Relevance sorting option did not apply");
  await marketSelects.nth(7).selectOption("featured");

  // Exercise all ten actual template compositions at the required device sizes.
  const expectedCompositions = ["editorial", "catalogue", "bento", "minimal", "lookbook", "booking", "portfolio", "local", "trade", "listing"];
  const expectedContentClasses = ["content-editorial", "content-dense", "content-bento", "content-editorial", "content-rail", "content-service", "content-masonry", "content-service", "content-spec", "content-property"];
  for (let index = 0; index < expectedCompositions.length; index++) {
    await page.locator(".ns-template-card").nth(index).getByRole("button", { name: /Preview design/ }).click();
    const renderedSite = page.locator(".ns-preview-site");
    await renderedSite.waitFor({ timeout: 10000 });
    const compositionClass = await renderedSite.getAttribute("class");
    const templateCardName = (await page.locator(".ns-template-card").nth(index).locator("h3").textContent())?.trim();
    assert.ok(compositionClass?.split(/\s+/).includes(`composition-${expectedCompositions[index]}`), `Template ${index + 1} (${templateCardName || "unknown"}) did not render ${expectedCompositions[index]}; rendered classes: ${compositionClass || "none"}`);
    await renderedSite.locator(`.${expectedContentClasses[index]}`).waitFor({ timeout: 5000 });

    await page.getByRole("button", { name: "Desktop preview" }).click();
    assert.ok(await renderedSite.boundingBox(), "Desktop preview did not render");
    await page.getByRole("button", { name: "Tablet preview" }).click();
    const tabletBox = await renderedSite.boundingBox();
    assert.ok(tabletBox && Math.abs(tabletBox.width - 768) <= 1, "Tablet preview is not 768px wide");
    await page.getByRole("button", { name: "390 by 844 mobile preview" }).click();
    const mobileBox = await renderedSite.boundingBox();
    assert.ok(mobileBox && Math.abs(mobileBox.width - 390) <= 1, "Mobile preview is not exactly 390px wide");
    assert.ok(mobileBox && Math.abs(mobileBox.height - 844) <= 1, "Mobile preview is not exactly 844px high");
    const mobileMenuDisplay = await page.locator(".ns-menu-toggle").evaluate(element => getComputedStyle(element).display);
    assert.notEqual(mobileMenuDisplay, "none", "Mobile device preview retained desktop navigation styling");
    const mobileHeroColumns = await page.locator(".ns-site-hero").evaluate(element => getComputedStyle(element).gridTemplateColumns.split(" ").length);
    assert.equal(mobileHeroColumns, 1, "Mobile device preview did not switch the hero to a single-column layout");

    await page.locator(".ns-site-hero-copy .ns-preview-action").click();
    await page.getByText("PREVIEW INTERACTION").waitFor({ timeout: 5000 });
    if (expectedCompositions[index] === "catalogue") {
      await page.locator(".ns-panel-close").click();
      await page.locator(".ns-sample-card .ns-preview-action").first().click();
      await page.getByText(/Your bag/).waitFor({ timeout: 5000 });
      await page.getByRole("button", { name: /Continue to sample checkout/ }).click();
      await page.getByText("Request received").waitFor({ timeout: 5000 });
    } else if (["booking", "local", "trade", "listing"].includes(expectedCompositions[index])) {
      await page.locator(".ns-preview-panel input[placeholder='Your name']").fill("Phase Two Booking Tester");
      await page.locator(".ns-preview-panel input[placeholder='Email address']").fill("booking-preview@example.test");
      await page.getByRole("button", { name: /Send sample request/ }).click();
      await page.getByText("Request received").waitFor({ timeout: 5000 });
    }
    await page.locator(".ns-panel-close").click();
    await page.getByRole("button", { name: "Toggle website navigation" }).click();
    await page.locator(".ns-site-nav nav.nav-open").waitFor({ timeout: 5000 });
    await page.getByRole("button", { name: "Close preview" }).click();
  }

  // Exhaustively open every published template in every active industry.
  // Batch browser-side interactions per industry to keep the full 2,120-template
  // audit practical in CI while still opening each template's actual preview.
  const industrySelect = page.locator(".ns-market-controls select").first();
  const industryIds = await industrySelect.locator("option").evaluateAll(options =>
    options.map(option => option.value).filter(value => value && value !== "all")
  );
  assert.equal(industryIds.length, 106, `Expected 106 active industries, found ${industryIds.length}`);
  const auditedTemplateIds = new Set();
  for (const industryId of industryIds) {
    await industrySelect.selectOption(industryId);
    await page.waitForFunction(id => {
      const select = document.querySelector(".ns-market-controls select");
      const result = document.querySelector(".ns-market-results span");
      return select?.value === id && result?.textContent?.trim() === "20 templates found"
        && document.querySelectorAll(".ns-template-card").length === 20;
    }, industryId, { timeout: 15000 });

    const industryTemplates = await page.evaluate(async (expectedIndustry) => {
      const waitUntil = async (predicate, label) => {
        const deadline = Date.now() + 5000;
        while (Date.now() < deadline) {
          if (predicate()) return;
          await new Promise(resolve => setTimeout(resolve, 10));
        }
        throw new Error(label);
      };
      const cards = [...document.querySelectorAll(".ns-template-card")];
      if (cards.length !== 20) throw new Error(`Industry ${expectedIndustry} rendered ${cards.length} cards instead of 20`);
      const ids = new Set();
      const names = new Set();
      const designKeys = new Set();
      const results = [];
      const visualSignatures = new Set();
      const industryArtFamily = cards[0]?.getAttribute("data-art-family");

      for (let index = 0; index < cards.length; index++) {
        const card = document.querySelectorAll(".ns-template-card")[index];
        const templateId = card.getAttribute("data-template-id");
        const industry = card.getAttribute("data-industry-slug");
        const designKey = card.getAttribute("data-design-key");
        const composition = card.getAttribute("data-composition");
        const artFamily = card.getAttribute("data-art-family");
        const artSignature = card.getAttribute("data-art-signature");
        const imageSet = card.getAttribute("data-image-set");
        const name = card.querySelector("h3")?.textContent?.trim() || "unnamed";
        if (!templateId || !designKey || !composition) throw new Error(`Template ${name} is missing stable identity or design configuration`);
        if (!artFamily || !artSignature || !imageSet) throw new Error(`Template ${name} is missing its industry art direction`);
        if (industry !== expectedIndustry) throw new Error(`Template ${name} is listed under ${industry}, expected ${expectedIndustry}`);
        if (ids.has(templateId)) throw new Error(`Duplicate template ID ${templateId} in ${expectedIndustry}`);
        ids.add(templateId);
        names.add(name);
        designKeys.add(designKey);

        const previewButton = card.querySelector(".ns-art-preview");
        if (!previewButton) throw new Error(`Template ${name} has no preview action`);
        previewButton.click();
        await waitUntil(
          () => document.querySelector(".ns-preview-site")?.getAttribute("data-template-id") === templateId,
          `Preview did not open the selected template ${name}`
        );
        const site = document.querySelector(".ns-preview-site");
        const classes = site?.getAttribute("class") || "";
        if (!classes.split(/\s+/).includes(`composition-${composition}`)) {
          throw new Error(`Template ${name} rendered the wrong composition: ${classes}`);
        }
        if (!classes.split(/\s+/).includes(`design-${designKey}`)) {
          throw new Error(`Template ${name} is missing its dedicated design identity class: ${designKey}`);
        }
        const navStyle = getComputedStyle(site.querySelector(".ns-site-nav"));
        const heroStyle = getComputedStyle(site.querySelector(".ns-site-hero"));
        const headingStyle = getComputedStyle(site.querySelector(".ns-site-hero-copy h2"));
        const mediaElement = site.querySelector(".ns-site-hero-media");
        const mediaStyle = mediaElement ? getComputedStyle(mediaElement) : null;
        visualSignatures.add([
          navStyle.paddingTop, navStyle.paddingBottom, navStyle.borderBottomWidth,
          navStyle.backgroundColor, heroStyle.minHeight, heroStyle.display,
          heroStyle.gridTemplateColumns, headingStyle.fontFamily,
          headingStyle.fontSize, mediaStyle?.height || "none"
        ].join("|"));
        if (site.getAttribute("data-industry-slug") !== expectedIndustry
          || site.getAttribute("data-design-key") !== designKey
          || site.getAttribute("data-art-family") !== artFamily
          || site.getAttribute("data-art-signature")?.split(":").pop() !== artSignature
          || site.getAttribute("data-image-set") !== imageSet
          || !site.getAttribute("data-conversion")) {
          throw new Error(`Template ${name} preview identity/configuration does not match its card`);
        }
        if (!site.querySelector(".ns-site-nav") || !site.querySelector(".ns-site-hero")
          || !site.querySelector(".ns-preview-footer") || !site.querySelector(".ns-site-hero-copy h2")) {
          throw new Error(`Template ${name} is missing core storefront structure`);
        }
        const imagesWithoutSource = [...site.querySelectorAll("img")].filter(image => !image.getAttribute("src")?.trim());
        if (imagesWithoutSource.length) throw new Error(`Template ${name} contains images without a source`);
        const heroMedia = site.querySelector(".ns-site-hero-media, .ns-campaign-cover-media, .ns-hero-cinematic-media, .ns-stay-gallery, .ns-event-gallery, .ns-hero-lookbook, .ns-inventory-grid, .ns-coverage-map, .ns-hero-centered-rule");
        if (!heroMedia || (!heroMedia.querySelector("img") && !heroMedia.querySelector(".ns-generated-art") && !heroMedia.classList.contains("ns-coverage-map") && !heroMedia.classList.contains("ns-hero-centered-rule"))) {
          throw new Error(`Template ${name} has no hero image, generated fallback or designed hero graphic`);
        }
        if (site.getBoundingClientRect().width <= 500) throw new Error(`Template ${name} desktop preview did not render at desktop width`);

        const mobileButton = document.querySelector('button[aria-label="390 by 844 mobile preview"]');
        if (!mobileButton) throw new Error("Mobile preview control is missing");
        mobileButton.click();
        await waitUntil(() => site.classList.contains("device-mobile"), `Mobile mode did not activate for ${name}`);
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const mobileRect = site.getBoundingClientRect();
        if (Math.abs(mobileRect.width - 390) > 1 || Math.abs(mobileRect.height - 844) > 1) {
          throw new Error(`390×844 mobile preview dimensions failed for ${name}: ${mobileRect.width}×${mobileRect.height}`);
        }
        if (site.scrollWidth > site.clientWidth + 2) {
          const offenders = [site, ...site.querySelectorAll("*")]
            .filter(element => element.scrollWidth > element.clientWidth + 2)
            .slice(0, 6)
            .map(element => ({
              className: typeof element.className === "string" ? element.className : "",
              scrollWidth: element.scrollWidth,
              clientWidth: element.clientWidth,
              text: (element.textContent || "").trim().slice(0, 60),
            }));
          throw new Error(`Mobile horizontal overflow in ${name}: ${JSON.stringify(offenders)}`);
        }

        const closeButton = document.querySelector('button[aria-label="Close preview"]');
        if (!closeButton) throw new Error(`Close preview control is missing for ${name}`);
        closeButton.click();
        await waitUntil(() => !document.querySelector(".ns-preview-site"), `Preview did not close for ${name}`);
        results.push({ id: templateId, name, designKey, composition });
      }
      if (names.size !== 20) throw new Error(`Industry ${expectedIndustry} has duplicate template names`);
      if (designKeys.size !== 20) throw new Error(`Industry ${expectedIndustry} has only ${designKeys.size} distinct design keys; expected 20`);
      if (visualSignatures.size !== 20) throw new Error(`Industry ${expectedIndustry} has only ${visualSignatures.size}/20 visually distinct rendered art directions`);
      if (!industryArtFamily) throw new Error(`Industry ${expectedIndustry} has no art family`);
      return results;
    }, industryId);

    for (const template of industryTemplates) {
      assert.ok(!auditedTemplateIds.has(template.id), `Duplicate published template ID ${template.id}`);
      auditedTemplateIds.add(template.id);
    }
  }
  assert.equal(auditedTemplateIds.size, 2120, `Expected to audit 2,120 templates, audited ${auditedTemplateIds.size}`);
  // Favourites must work across industries, not just the currently loaded page.
  await page.locator(".ns-market-controls select").first().selectOption("fashion");
  await page.getByText(/20 templates found/).waitFor({ timeout: 10000 });
  await page.locator(".ns-template-card").first().locator('button[aria-label="Add favourite"]').click();
  await page.locator(".ns-template-card").first().locator('button[aria-label="Remove favourite"]').waitFor({ timeout: 10000 });
  await page.locator(".ns-market-controls select").first().selectOption("restaurant");
  await page.getByText(/20 templates found/).waitFor({ timeout: 10000 });
  await page.locator(".ns-template-card").first().locator('button[aria-label="Add favourite"]').click();
  await page.locator(".ns-template-card").first().locator('button[aria-label="Remove favourite"]').waitFor({ timeout: 10000 });
  await page.locator(".ns-market-controls select").first().selectOption("all");
  await page.getByRole("button", { name: /Favourites/ }).click();
  await page.getByText(/^2 templates found$/).waitFor({ timeout: 10000 });
  await page.locator(".ns-template-card").nth(1).waitFor({ timeout: 10000 });
  assert.equal(await page.locator(".ns-template-card").count(), 2, "Favourites did not return saved templates from multiple industries");
  await page.getByText("MOST SAVED", { exact: true }).waitFor({ timeout: 10000 });
  await page.getByText("FEATURED INDUSTRIES", { exact: true }).waitFor({ timeout: 10000 });

  // A free merchant cannot select a premium template, and the UI explains the required plan.
  await page.getByRole("button", { name: /Favourites/ }).click();
  await page.locator(".ns-market-controls select").first().selectOption("footwear");
  await page.getByText(/20 templates found/).waitFor({ timeout: 10000 });
  const premiumCard = page.locator(".ns-template-card").filter({ hasText: "Premium" }).first();
  await premiumCard.waitFor({ timeout: 10000 });
  await premiumCard.getByRole("button", { name: /Use template/ }).click();
  await page.locator(".ns-market-error").filter({ hasText: /requires the GROWTH plan/ }).waitFor({ timeout: 10000 });

  await page.goto("http://127.0.0.1:3000/register");
  await page.getByLabel("Your name").fill("Phase Two Platform Admin");
  await page.getByLabel("Email address").fill("admin@test.invalid");
  await page.getByLabel("Password").fill("NaijaShop-Admin-Strong-Password-2026");
  await page.getByRole("button", { name: /Create account/ }).click();
  await page.getByText(/account has been created/i).waitFor({ timeout: 15000 });
  email = messages.at(-1)?.text ?? "";
  const adminVerifyUrl = email.match(/http:\/\/127\.0\.0\.1:3000\/api\/auth\/verify-email\?token=[a-f0-9]{64}/)?.[0];
  assert.ok(adminVerifyUrl, "Platform admin verification email was not captured");
  await page.goto(adminVerifyUrl);
  await page.goto("http://127.0.0.1:3000/login");
  await page.getByLabel("Email address").fill("admin@test.invalid");
  await page.getByLabel("Password").fill("NaijaShop-Admin-Strong-Password-2026");
  await page.getByRole("button", { name: /Log in/ }).click();
  await page.waitForURL("**/merchant", { timeout: 15000 });
  await page.goto("http://127.0.0.1:3000/admin");
  await page.getByRole("button", { name: "Templates", exact: true }).click();
  await page.getByText("Manage the design library.").waitFor({ timeout: 15000 });
  const createTemplateButton = page.getByRole("button", { name: /Create template/ });
  await page.waitForFunction(() => { const button = [...document.querySelectorAll("button")].find(item => item.textContent?.includes("Create template")); return !!button && !button.disabled; }, null, { timeout: 15000 });
  await createTemplateButton.click();
  await page.getByText("New draft created.").waitFor({ timeout: 15000 });
  await page.getByLabel("Template name").fill("Phase Two Admin QA Template");
  await page.getByRole("button", { name: /Save new version/ }).click();
  await page.getByText("Changes saved as a new version.").waitFor({ timeout: 10000 });
  await page.getByRole("heading", { name: "Phase Two Admin QA Template" }).waitFor({ timeout: 10000 });
  const originalIndustry = await page.getByTestId("template-industry").inputValue();
  await page.getByTestId("template-industry").selectOption(originalIndustry === "footwear" ? "fashion" : "footwear");
  await page.getByRole("button", { name: /Save new version/ }).click();
  await page.getByText("Changes saved as a new version.").waitFor({ timeout: 10000 });
  await page.getByText(/Version 3 ·/).waitFor({ timeout: 10000 });
  const editedVersionRow = page.locator(".ns-admin-version-history > div").filter({ hasText: /Version 2 ·/ });
  await editedVersionRow.getByRole("button", { name: "Restore" }).click();
  await page.getByText("Version restored as a new draft.").waitFor({ timeout: 10000 });
  await page.getByText(/Version 4 ·/).waitFor({ timeout: 10000 });
  assert.equal(await page.getByTestId("template-industry").inputValue(), originalIndustry, "Restoring a template version did not restore its original industry assignment");
  await page.getByRole("heading", { name: "Phase Two Admin QA Template" }).waitFor({ timeout: 10000 });
  await page.getByRole("button", { name: /Preview changes/ }).click();
  await page.locator(".ns-preview-site").waitFor({ timeout: 10000 });
  await page.getByRole("button", { name: "Close preview" }).click();
  await page.getByRole("button", { name: "Duplicate", exact: true }).click();
  await page.getByText("Duplicate created as a draft.").waitFor({ timeout: 10000 });
  const copyRow = page.locator(".ns-admin-template-list").getByText("Phase Two Admin QA Template Copy", { exact: true });
  await copyRow.waitFor({ timeout: 10000 });
  await copyRow.click();
  await page.getByRole("heading", { name: "Phase Two Admin QA Template Copy" }).waitFor({ timeout: 10000 });
  await page.getByRole("button", { name: "Archive", exact: true }).click();
  await page.getByText("Template archived.").waitFor({ timeout: 10000 });
  await page.locator(".ns-template-status.status-archived").waitFor({ timeout: 10000 });
  await page.getByRole("button", { name: "Restore", exact: true }).first().click();
  await page.getByText("Template draft.").waitFor({ timeout: 10000 });
  await page.locator(".ns-template-status.status-draft").waitFor({ timeout: 10000 });
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await page.getByText("Template published.").waitFor({ timeout: 10000 });
  await page.locator(".ns-template-status.status-published").waitFor({ timeout: 10000 });

  // Administrators can create, feature, deactivate and safely delete-guard industries.
  page.on("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Industries", exact: true }).click();
  await page.getByText("Shape the marketplace.").waitFor({ timeout: 15000 });
  await page.getByRole("button", { name: /New industry/ }).click();
  await page.getByTestId("industry-name").fill("QA Test Industry");
  await page.getByTestId("industry-slug").fill("qa-test-industry");
  await page.getByTestId("industry-description").fill("A temporary industry used to verify administrator directory controls.");
  await page.getByTestId("industry-group").selectOption("Services");
  await page.getByTestId("industry-subcategories").fill("QA Service\nQA Consultancy");
  await page.getByTestId("industry-modules").fill("Enquiries, Bookings");
  await page.getByTestId("industry-sort").fill("900");
  await page.getByTestId("industry-featured").check();
  await page.getByTestId("industry-save").click();
  await page.getByText("Industry created and its starter templates generated.").waitFor({ timeout: 20000 });
  await page.getByTestId("industry-search").fill("QA Test Industry");
  const qaIndustryRow = page.locator(".ns-admin-template-list").getByText("QA Test Industry", { exact: true });
  await qaIndustryRow.waitFor({ timeout: 10000 });
  await qaIndustryRow.click();
  await page.locator(".ns-admin-handoff-note").filter({ hasText: /20 templates/ }).waitFor({ timeout: 10000 });
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByText(/referenced by 20 templates/).waitFor({ timeout: 10000 });
  await page.getByTestId("industry-active").uncheck();
  await page.getByTestId("industry-save").click();
  await page.locator(".ns-admin-template-list").getByText(/inactive/).first().waitFor({ timeout: 15000 });
  await page.getByTestId("industry-slug").fill("qa-test-industry-renamed");
  await page.getByTestId("industry-save").click();
  await page.getByText(/EDIT INDUSTRY \/ qa-test-industry-renamed/).waitFor({ timeout: 15000 });
  await page.getByTestId("industry-search").fill("qa-test-industry-renamed");
  await page.locator(".ns-admin-template-list").getByText("QA Test Industry", { exact: true }).waitFor({ timeout: 10000 });

  // Verify a real merchant can apply an industry-matched template to their workspace.
  // Use the already-authenticated super-admin to exercise a brand-new merchant onboarding journey.
  await page.goto("http://127.0.0.1:3000/templates");
  await page.getByRole("button", { name: "Workspace", exact: true }).waitFor({ timeout: 15000 });
  await page.locator(".ns-market-controls select").first().selectOption("footwear");
  await page.getByText(/20 templates found/).waitFor({ timeout: 10000 });
  const chosenTemplateName = (await page.locator(".ns-template-card h3").first().textContent())?.trim();
  await page.locator(".ns-template-card").first().getByRole("button", { name: /Use template/ }).click();
  await page.waitForURL("**/onboarding", { timeout: 15000 });
  await page.getByPlaceholder("e.g. SoleMate").fill("SoleMate Phase Two Test");
  await page.getByPlaceholder("you@yourbusiness.ng").fill("owner@solemate.ng");
  await page.getByPlaceholder("+234...").fill("+2348012345678");
  await page.getByPlaceholder("Street address").fill("12 Test Street");
  await page.getByPlaceholder("e.g. Ikeja").fill("Ikeja");
  await page.getByPlaceholder("e.g. Lagos").fill("Lagos");
  await page.getByPlaceholder("What do you sell or provide?").fill("Handcrafted footwear for everyday use.");
  await page.getByRole("button", { name: "Create my workspace" }).click();
  await page.getByText("Your workspace", { exact: false }).waitFor({ timeout: 15000 });
  await page.getByRole("button", { name: "Open my workspace" }).click();
  await page.waitForURL("**/merchant", { timeout: 15000 });
  // Finish the journey on a phone viewport. The quick workspace navigation and the
  // hamburger rail are mobile-only controls, so the test must exercise the real
  // mobile layout rather than a desktop window.
  await page.setViewportSize({ width: 390, height: 844 });
  const mobileShortcuts = page.locator(".mobile-shortcuts");
  await mobileShortcuts.waitFor({ state: "visible", timeout: 15000 });
  assert.ok(await mobileShortcuts.isVisible(), "Mobile quick navigation is not visible at 390×844");
  assert.equal(await mobileShortcuts.getByRole("button").count(), 5, "Mobile quick navigation is missing shortcuts");
  await page.getByRole("button", { name: "Open workspace navigation" }).click();
  await page.locator("#merchant-navigation.mobile-open").waitFor({ timeout: 10000 });
  assert.equal(await page.locator(".workspace-mobile-trigger").getAttribute("aria-expanded"), "true", "Mobile rail did not report itself as open");
  await page.locator(".workspace-rail").getByRole("button", { name: "Collapse navigation" }).click();
  await page.locator("#merchant-navigation.mobile-open").waitFor({ state: "detached", timeout: 10000 });
  assert.equal(await page.locator(".workspace-mobile-trigger").getAttribute("aria-expanded"), "false", "Mobile rail did not close from its own close control");
  await mobileShortcuts.getByRole("button", { name: "Store", exact: true }).click();
  await page.locator(".mobile-shortcuts").getByRole("button", { name: "Store", exact: true }).waitFor({ timeout: 10000 });
  await page.getByRole("link", { name: /Open website studio/ }).first().click();
  await page.waitForURL("**/merchant/website", { timeout: 15000 });
  await page.getByTestId("builder-template-handoff").waitFor({ timeout: 15000 });
  await page.getByText(/sections and sample content transferred/).waitFor({ timeout: 10000 });
  await page.locator(".wb-preview-frame .sf-root").waitFor({ timeout: 20000 });
  const handoffText = await page.getByTestId("builder-template-handoff").innerText();
  assert.ok(chosenTemplateName && handoffText.includes(chosenTemplateName), `Builder did not retain the selected template: ${handoffText.slice(0, 200)}`);
  const builderDesignKey = await page.locator(".wb-preview-frame .sf-root").getAttribute("data-design-key");
  assert.ok(builderDesignKey, "Builder preview did not render the selected template design");

  await page.getByRole("button", { name: "Sections", exact: true }).click();
  await page.locator(".wb-preview-frame .sf-main > .sf-section").first().click();
  const heroTitleInput = page.locator(".wb-inspector").getByLabel("Title", { exact: true }).first();
  await heroTitleInput.waitFor({ timeout: 10000 });
  await heroTitleInput.fill("SoleMate Personal Direction");
  await page.locator(".wb-preview-frame").getByText("SoleMate Personal Direction").first().waitFor({ timeout: 10000 });
  await page.getByRole("button", { name: /Save draft/ }).click();
  await page.getByText("Draft saved.").waitFor({ timeout: 15000 });
  await page.reload();
  await page.locator(".wb-preview-frame .sf-root").waitFor({ timeout: 20000 });
  assert.equal(await page.locator(".wb-preview-frame .sf-root").getAttribute("data-design-key"), builderDesignKey, "Reloading the builder lost the selected template design");
  await page.getByText("SoleMate Personal Direction").first().waitFor({ timeout: 10000 });

  await page.getByRole("button", { name: /^Publish$/ }).click();
  await page.getByRole("button", { name: /Publish now/ }).click();
  await page.getByText(/Your website is live/).waitFor({ timeout: 20000 });
  await page.getByRole("button", { name: "Domain", exact: true }).click();
  const storefrontSlug = (await page.locator(".wb-domain-note").innerText()).match(/\/store\/([a-z0-9-]+)/)?.[1];
  assert.ok(storefrontSlug, "Published storefront did not provide a public path");
  await page.goto(`http://127.0.0.1:3000/store/${storefrontSlug}`);
  await page.locator(".sf-root").waitFor({ timeout: 20000 });
  assert.equal(await page.locator(".sf-root").getAttribute("data-design-key"), builderDesignKey, "Published storefront did not retain the selected template composition");
  await page.getByText("SoleMate Personal Direction").first().waitFor({ timeout: 10000 });

  console.log(`Browser E2E passed: Phase 1 account/workspace flows; all 2,120 published templates across 106 industries opened individually; desktop/tablet/390×844 mobile previews, responsive navigation, hero interactions, distinct design directions, template version/industry restoration, admin lifecycle and merchant template selection.`);

} catch (error) {
  if (activePage) { console.error("FAILURE URL", activePage.url()); console.error("FAILURE BODY", (await activePage.locator("body").innerText().catch(() => "")).replace(/\n+/g, " | ").slice(0, 1200)); }
  throw error;
} finally {
  if (browser) await browser.close();
  app.kill("SIGTERM");
  mailServer.close();
}
