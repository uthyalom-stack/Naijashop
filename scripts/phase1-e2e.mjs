import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE_PATH ?? "playwright");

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
    RESEND_API_KEY: "e2e-resend-key",
    RESEND_FROM_EMAIL: "NaijaShop E2E <test@example.test>",
    RESEND_API_URL: "http://127.0.0.1:4010/emails",
    SUPER_ADMIN_EMAIL: "admin@test.invalid",
  },
  stdio: "inherit",
});
let browser;
try {
  let healthy = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    try { const response = await fetch("http://127.0.0.1:3000/api/health"); if (response.ok) { healthy = true; break; } } catch {}
    await delay(500);
  }
  assert.equal(healthy, true, "NaijaShop server did not become healthy");
  browser = await chromium.launch({ headless: true });
  let page = await browser.newPage({ viewport: { width: 390, height: 844 } });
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
  await page.getByRole("button", { name: /Preview design/ }).first().click();
  await page.getByRole("button", { name: "390 by 844 mobile preview" }).click();
  await page.getByText("390 × 844").first().waitFor({ timeout: 10000 });
  await page.getByRole("button", { name: "Close preview" }).click();
  await page.locator(".ns-market-controls select").first().selectOption("fashion");
  await page.getByText(/20 templates found/).waitFor({ timeout: 10000 });

  // Exercise all ten actual template compositions at the required device sizes.
  const expectedCompositions = ["editorial", "catalogue", "bento", "minimal", "lookbook", "booking", "portfolio", "local", "trade", "listing"];
  const expectedContentClasses = ["ns-editorial", "ns-catalogue", "ns-bento", "ns-minimal", "ns-lookbook", "ns-booking", "ns-portfolio", "ns-local", "ns-trade", "ns-listing"];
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
  // This is deliberately a browser-level check: each card must open its own saved
  // template configuration, render the matching design, and remain responsive.
  const industrySelect = page.locator(".ns-market-controls select").first();
  const industryIds = await industrySelect.locator("option").evaluateAll(options =>
    options.map(option => option.value).filter(value => value && value !== "all")
  );
  assert.equal(industryIds.length, 106, `Expected 106 active industries, found ${industryIds.length}`);
  const auditedTemplateIds = new Set();
  const templateFailures = [];
  for (const industryId of industryIds) {
    await industrySelect.selectOption(industryId);
    await page.waitForFunction(id => {
      const select = document.querySelector(".ns-market-controls select");
      const result = document.querySelector(".ns-market-results span");
      return select?.value === id && result?.textContent?.trim() === "20 templates found"
        && document.querySelectorAll(".ns-template-card").length === 20;
    }, industryId, { timeout: 15000 });
    const cards = page.locator(".ns-template-card");
    assert.equal(await cards.count(), 20, `Industry ${industryId} does not expose exactly twenty templates`);
    const industryKeys = new Set();
    const industryNames = new Set();
    for (let index = 0; index < 20; index++) {
      const card = cards.nth(index);
      const templateId = await card.getAttribute("data-template-id");
      const cardIndustry = await card.getAttribute("data-industry-slug");
      const designKey = await card.getAttribute("data-design-key");
      const composition = await card.getAttribute("data-composition");
      const templateName = (await card.locator("h3").textContent())?.trim() || "unnamed";
      assert.ok(templateId, `Industry ${industryId} template ${index + 1} has no stable ID`);
      assert.equal(cardIndustry, industryId, `Template ${templateName} is listed under the wrong industry`);
      assert.ok(designKey, `Template ${templateName} has no design key`);
      assert.ok(composition, `Template ${templateName} has no composition`);
      assert.ok(!auditedTemplateIds.has(templateId), `Duplicate published template ID ${templateId}`);
      auditedTemplateIds.add(templateId);
      industryKeys.add(designKey);
      industryNames.add(templateName);

      await card.getByRole("button", { name: /Preview design/ }).click();
      const renderedSite = page.locator(".ns-preview-site");
      await renderedSite.waitFor({ timeout: 10000 });
      assert.equal(await renderedSite.getAttribute("data-template-id"), templateId,
        `Preview opened the wrong template for ${industryId}: ${templateName}`);
      assert.equal(await renderedSite.getAttribute("data-industry-slug"), industryId,
        `Preview rendered the wrong industry for ${templateName}`);
      assert.equal(await renderedSite.getAttribute("data-design-key"), designKey,
        `Preview rendered a different design key for ${templateName}`);
      const renderedClasses = (await renderedSite.getAttribute("class")) || "";
      assert.ok(renderedClasses.split(/\s+/).includes(`composition-${composition}`),
        `Template ${templateName} did not render its configured ${composition} composition`);
      await renderedSite.locator(".ns-site-nav").waitFor({ timeout: 5000 });
      await renderedSite.locator(".ns-site-hero").waitFor({ timeout: 5000 });
      await renderedSite.locator(".ns-preview-footer").waitFor({ timeout: 5000 });
      assert.ok(await renderedSite.locator(".ns-site-hero-copy h2").count(),
        `Template ${templateName} has no rendered hero heading`);

      // Desktop, tablet and exact 390×844 mobile dimensions are checked for
      // every template, not just one representative per composition.
      const desktopBox = await renderedSite.boundingBox();
      assert.ok(desktopBox && desktopBox.width > 500, `Desktop preview failed for ${templateName}`);
      await page.getByRole("button", { name: "Tablet preview" }).click();
      const tabletBox = await renderedSite.boundingBox();
      assert.ok(tabletBox && Math.abs(tabletBox.width - 768) <= 1, `Tablet preview width failed for ${templateName}`);
      await page.getByRole("button", { name: "390 by 844 mobile preview" }).click();
      const mobileBox = await renderedSite.boundingBox();
      assert.ok(mobileBox && Math.abs(mobileBox.width - 390) <= 1 && Math.abs(mobileBox.height - 844) <= 1,
        `390×844 mobile preview dimensions failed for ${templateName}`);
      const heroColumns = await renderedSite.locator(".ns-site-hero").evaluate(element =>
        getComputedStyle(element).gridTemplateColumns.split(" ").length
      );
      assert.equal(heroColumns, 1, `Mobile hero did not collapse to one column for ${templateName}`);
      const overflowDetails = await renderedSite.evaluate(root => ({
        root: { scrollWidth: root.scrollWidth, clientWidth: root.clientWidth },
        offenders: [root, ...root.querySelectorAll("*")]
          .filter(element => element.scrollWidth > element.clientWidth + 2)
          .slice(0, 10)
          .map(element => ({
            tag: element.tagName.toLowerCase(),
            className: typeof element.className === "string" ? element.className : "",
            text: (element.textContent || "").trim().slice(0, 70),
            scrollWidth: element.scrollWidth,
            clientWidth: element.clientWidth,
          })),
      }));
      assert.ok(overflowDetails.root.scrollWidth <= overflowDetails.root.clientWidth + 2,
        `Mobile storefront has horizontal overflow: ${templateName} ${JSON.stringify(overflowDetails)}`);

      // Every mobile navigation control must open and close.
      const menuToggle = renderedSite.getByRole("button", { name: "Toggle website navigation" });
      await menuToggle.click();
      await renderedSite.locator(".ns-site-nav nav.nav-open").waitFor({ timeout: 5000 });
      await menuToggle.click();
      await renderedSite.locator(".ns-site-nav nav.nav-open").waitFor({ state: "detached", timeout: 5000 }).catch(async () => {
        const open = await renderedSite.locator(".ns-site-nav nav.nav-open").count();
        assert.equal(open, 0, `Mobile navigation did not close for ${templateName}`);
      });

      // The primary hero action must open a working preview interaction.
      await renderedSite.locator(".ns-site-hero-copy .ns-preview-action").click();
      await renderedSite.getByText("PREVIEW INTERACTION").waitFor({ timeout: 5000 });
      await renderedSite.locator(".ns-panel-close").click();
      await page.getByRole("button", { name: "Close preview" }).click();
    }
    assert.equal(industryNames.size, 20, `Industry ${industryId} has duplicate template names`);
    assert.ok(industryKeys.size >= 10, `Industry ${industryId} has fewer than ten distinct design directions`);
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
  await page.locator(".ns-template-card").nth(1).waitFor({ timeout: 10000 });
  assert.equal(await page.locator(".ns-template-card").count(), 2, "Favourites did not return saved templates from multiple industries");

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
  const originalIndustry = await page.getByLabel("Industry").inputValue();
  await page.getByLabel("Industry").selectOption(originalIndustry === "footwear" ? "fashion" : "footwear");
  await page.getByRole("button", { name: /Save new version/ }).click();
  await page.getByText("Changes saved as a new version.").waitFor({ timeout: 10000 });
  await page.getByText(/Version 3 ·/).waitFor({ timeout: 10000 });
  const editedVersionRow = page.locator(".ns-admin-version-history > div").filter({ hasText: /Version 2 ·/ });
  await editedVersionRow.getByRole("button", { name: "Restore" }).click();
  await page.getByText("Version restored as a new draft.").waitFor({ timeout: 10000 });
  await page.getByText(/Version 4 ·/).waitFor({ timeout: 10000 });
  assert.equal(await page.getByLabel("Industry").inputValue(), originalIndustry, "Restoring a template version did not restore its original industry assignment");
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
  await page.getByRole("button", { name: "Storefront", exact: true }).click();
  await page.locator(".ns-preview-site").waitFor({ timeout: 15000 });
  await page.getByText(chosenTemplateName || "missing selected template").waitFor({ timeout: 10000 });
  assert.ok(await page.locator(".ns-preview-site").count(), "Selected template was not applied during merchant onboarding");
  const selectedSiteClass = await page.locator(".ns-preview-site").getAttribute("class");
  await page.getByRole("button", { name: /^Publish$/ }).click();
  await page.getByText("Your storefront is live.").waitFor({ timeout: 15000 });
  const storefrontPath = await page.locator(".preview-open").getAttribute("href");
  assert.ok(storefrontPath, "Published storefront did not provide a public path");
  await page.goto(`http://127.0.0.1:3000${storefrontPath}`);
  await page.locator(".ns-preview-site").waitFor({ timeout: 15000 });
  const publishedSiteClass = await page.locator(".ns-preview-site").getAttribute("class");
  assert.equal(publishedSiteClass, selectedSiteClass, "Published storefront did not retain the selected template composition");
  await page.getByText(/Official business storefront/).waitFor({ timeout: 10000 });

  console.log(`Browser E2E passed: Phase 1 account/workspace flows; all 2,120 templates across 106 industries opened individually; desktop/tablet/390×844 mobile previews, responsive navigation, hero interactions, distinct design directions, template version/industry restoration, admin lifecycle and merchant template selection.`);

} finally {
  if (browser) await browser.close();
  app.kill("SIGTERM");
  mailServer.close();
}
