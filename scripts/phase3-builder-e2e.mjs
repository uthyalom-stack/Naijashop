import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";

const playwright = await import(process.env.PLAYWRIGHT_MODULE_PATH ?? "playwright");
const { chromium } = playwright.default ?? playwright;

const PORT = Number(process.env.E2E_PORT ?? 3002);
const APP = `http://127.0.0.1:${PORT}`;
const stamp = Date.now();
const ownerEmail = `phase-three-owner-${stamp}@example.test`;
const rivalEmail = `phase-three-rival-${stamp}@example.test`;
const password = "NaijaShop-E2E-Strong-Password-2026";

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
await new Promise(resolve => mailServer.listen(4011, "127.0.0.1", resolve));

const app = spawn(process.execPath, ["dist/index.js"], {
  env: {
    ...process.env,
    NODE_ENV: "production",
    PORT: String(PORT),
    HOST: "127.0.0.1",
    APP_URL: APP,
    SESSION_SECRET: "naijashop-phase-three-e2e-session-secret-32-chars",
    AUTH_RATE_LIMIT_MAX_ATTEMPTS: "200",
    RESEND_API_KEY: "e2e-resend-key",
    RESEND_FROM_EMAIL: "NaijaShop E2E <test@example.test>",
    RESEND_API_URL: "http://127.0.0.1:4011/emails",
  },
  stdio: "inherit",
});

let browser;
let activePage = null;
const step = message => console.log(`  ok ${message}`);
const SHOT_DIR = process.env.E2E_SCREENSHOTS;
const shot = async (targetPage, name) => {
  if (!SHOT_DIR) return;
  await targetPage.screenshot({ path: `${SHOT_DIR}/${name}.png`, fullPage: false });
};

async function verifyLatestEmail() {
  const email = messages.at(-1)?.text ?? "";
  const url = email.match(/http:\/\/127\.0\.0\.1:\d+\/api\/auth\/verify-email\?token=[a-f0-9]{64}/)?.[0];
  assert.ok(url, "Registration verification email was not captured");
  return url;
}

async function register(context, email, name) {
  const page = await context.newPage();
  await page.goto(`${APP}/register`);
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: /Create account/ }).click();
  await page.getByText(/account has been created/i).waitFor({ timeout: 15000 });
  await page.goto(await verifyLatestEmail());
  await page.getByText(/verified/i).waitFor({ timeout: 10000 });
  await page.goto(`${APP}/login`);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: /Log in/ }).click();
  await page.waitForURL("**/merchant", { timeout: 15000 }).catch(async error => {
    console.error("LOGIN FAILED", page.url(), (await page.locator("body").innerText().catch(() => "")).replace(/\n+/g, " | ").slice(0, 400));
    throw error;
  });
  return page;
}

async function completeOnboarding(page, businessName, email) {
  await page.goto(`${APP}/onboarding`);
  await page.getByPlaceholder("e.g. SoleMate").fill(businessName);
  await page.getByPlaceholder("you@yourbusiness.ng").fill(email);
  await page.getByPlaceholder("+234...").fill("+2348012345678");
  await page.getByPlaceholder("Street address").fill("12 Builder Test Street");
  await page.getByPlaceholder("e.g. Ikeja").fill("Ikeja");
  await page.getByPlaceholder("e.g. Lagos").fill("Lagos");
  await page.getByPlaceholder("What do you sell or provide?").fill("A business built through the Phase 3 website studio.");
  await page.getByRole("button", { name: "Create my workspace" }).click();
  await page.getByText("Your workspace", { exact: false }).waitFor({ timeout: 15000 });
  await page.getByRole("button", { name: "Open my workspace" }).click();
  await page.waitForURL("**/merchant", { timeout: 15000 });
}

async function siteFacts(page) {
  return page.locator(".wb-preview-frame .sf-root").evaluate(element => ({
    recipe: element.getAttribute("data-recipe"),
    designKey: element.getAttribute("data-design-key"),
    signature: element.getAttribute("data-design-signature"),
    heroLayout: element.getAttribute("data-hero-layout"),
    cardLayout: element.getAttribute("data-card-layout"),
    accent: element.style.getPropertyValue("--sf-accent").trim(),
    className: element.className,
  }));
}

try {
  let healthy = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    try { const response = await fetch(`${APP}/api/health`); if (response.ok) { healthy = true; break; } } catch {}
    await delay(500);
  }
  assert.equal(healthy, true, "NaijaShop server did not become healthy");
  browser = await chromium.launch({ headless: true });

  // 1. Non-commerce merchant: select a service-industry template, onboard, build.
  const ownerContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await register(ownerContext, ownerEmail, "Phase Three Owner");
  activePage = page;
  page.on("dialog", dialog => dialog.accept());
  step("owner account registered, verified and logged in");

  await page.goto(`${APP}/templates`);
  await page.getByRole("button", { name: "Workspace", exact: true }).waitFor({ timeout: 15000 });
  await page.locator(".ns-market-controls select").first().selectOption("salon");
  await page.getByText(/20 templates found/).waitFor({ timeout: 10000 });
  const chosenCard = page.locator(".ns-template-card").nth(1);
  const chosenTemplateName = (await chosenCard.locator("h3").textContent())?.trim();
  const chosenDesignKey = await chosenCard.getAttribute("data-design-key");
  assert.ok(chosenDesignKey, "Selected template did not expose its design key");
  await chosenCard.getByRole("button", { name: /Use template/ }).click();
  await page.waitForURL("**/onboarding", { timeout: 15000 });
  await page.getByPlaceholder("e.g. SoleMate").fill("Phase Three Salon");
  await page.getByPlaceholder("you@yourbusiness.ng").fill("salon@example.test");
  await page.getByPlaceholder("+234...").fill("+2348012345678");
  await page.getByPlaceholder("Street address").fill("22 Studio Road");
  await page.getByPlaceholder("e.g. Ikeja").fill("Ikeja");
  await page.getByPlaceholder("e.g. Lagos").fill("Lagos");
  await page.getByPlaceholder("What do you sell or provide?").fill("Hair and beauty appointments in Lagos.");
  await page.getByRole("button", { name: "Create my workspace" }).click();
  await page.getByText("Your workspace", { exact: false }).waitFor({ timeout: 15000 });
  await page.getByRole("button", { name: "Open my workspace" }).click();
  await page.waitForURL("**/merchant", { timeout: 15000 });
  step("template selected, business created and workspace opened");

  // Mobile navigation must still work inside the real workspace.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".mobile-shortcuts").waitFor({ state: "visible", timeout: 15000 });
  await page.getByRole("button", { name: "Open workspace navigation" }).click();
  await page.locator("#merchant-navigation.mobile-open").waitFor({ timeout: 10000 });
  assert.equal(await page.locator(".workspace-mobile-trigger").getAttribute("aria-expanded"), "true", "Mobile rail did not report itself as open");
  await page.locator(".workspace-rail").getByRole("button", { name: "Collapse navigation" }).click();
  await page.locator("#merchant-navigation.mobile-open").waitFor({ state: "detached", timeout: 10000 });
  assert.equal(await page.locator(".workspace-mobile-trigger").getAttribute("aria-expanded"), "false", "Mobile rail did not close from its own close control");
  await page.locator(".mobile-shortcuts").getByRole("button", { name: "Store", exact: true }).click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("button", { name: "Collapse navigation" }).click();
  await page.locator(".workspace-rail.rail-collapsed").waitFor({ timeout: 10000 });
  await page.getByRole("button", { name: "Expand navigation" }).click();
  await page.locator(".workspace-rail.rail-collapsed").waitFor({ state: "detached", timeout: 10000 });
  await page.getByRole("link", { name: /Open website studio/ }).first().click();
  await page.waitForURL("**/merchant/website", { timeout: 15000 });
  step("mobile hamburger, rail close, desktop rail collapse and Store shortcut reach the website studio");

  await page.getByTestId("builder-template-handoff").waitFor({ timeout: 20000 });
  await page.locator(".wb-preview-frame .sf-root").waitFor({ timeout: 20000 });
  assert.ok((await page.locator(".selected-template-card strong").textContent() ?? "").includes(chosenTemplateName ?? ""), "Builder did not keep the selected template");
  await page.getByText(/sections and sample content transferred/).waitFor({ timeout: 10000 });
  const selected = await siteFacts(page);
  assert.equal(selected.designKey, chosenDesignKey, "Builder preview did not render the selected template design");
  assert.ok(selected.recipe, "Builder preview is missing its design recipe");
  assert.ok(selected.signature, "Builder preview is missing its design signature");
  step(`builder preserved the selected template (${chosenDesignKey} / ${selected.recipe})`);

  // The generated home page must match the recipe rather than a generic shop.
  const homeSectionTypes = await page.locator(".wb-preview-frame .sf-main > .sf-section").evaluateAll(nodes => nodes.map(node => node.getAttribute("data-section-type")));
  assert.ok(!homeSectionTypes.includes("productGrid"), `Service industry received commerce sections: ${homeSectionTypes.join(", ")}`);
  assert.ok(homeSectionTypes.includes("services") || homeSectionTypes.includes("booking"), `Service industry is missing service or booking sections: ${homeSectionTypes.join(", ")}`);
  step(`home page uses industry-appropriate sections (${homeSectionTypes.join(", ")})`);

  // 2. Section management: add, duplicate, hide, reorder, undo, delete, persist.
  const rows = page.locator(".wb-sections .wb-section-row");
  const startCount = await rows.count();
  await page.locator(".wb-library button").filter({ hasText: "Customer reviews" }).first().click();
  await rows.nth(startCount).waitFor({ timeout: 10000 });
  assert.equal(await rows.count(), startCount + 1, "Adding a section did not append it");
  await rows.last().getByRole("button", { name: "Duplicate section" }).click();
  assert.equal(await rows.count(), startCount + 2, "Duplicating a section did not add a copy");
  await rows.last().getByRole("button", { name: "Hide section" }).click();
  assert.ok((await rows.last().getAttribute("class"))?.includes("is-hidden"), "Hidden section was not marked hidden");
  await rows.last().getByRole("button", { name: "Show section" }).click();
  const orderBefore = await rows.evaluateAll(nodes => nodes.map(node => node.getAttribute("data-section-id")));
  await rows.first().getByRole("button", { name: "Move section down" }).click();
  const orderAfter = await rows.evaluateAll(nodes => nodes.map(node => node.getAttribute("data-section-id")));
  assert.deepEqual(orderAfter.slice(0, 2), [orderBefore[1], orderBefore[0]], "Moving a section down did not reorder it");
  await page.getByRole("button", { name: "Undo" }).click();
  assert.deepEqual(await rows.evaluateAll(nodes => nodes.map(node => node.getAttribute("data-section-id"))), orderBefore, "Undo did not restore the section order");
  await page.getByRole("button", { name: "Redo" }).click();
  assert.deepEqual(await rows.evaluateAll(nodes => nodes.map(node => node.getAttribute("data-section-id"))), orderAfter, "Redo did not reapply the section order");
  await rows.last().getByRole("button", { name: "Delete section" }).click();
  assert.equal(await rows.count(), startCount + 1, "Deleting a section did not remove it");
  await page.getByRole("button", { name: /Save draft/ }).click();
  await page.getByText("Draft saved.").waitFor({ timeout: 15000 });
  const savedOrder = await rows.evaluateAll(nodes => nodes.map(node => node.getAttribute("data-section-id")));
  await page.reload();
  await page.locator(".wb-sections .wb-section-row").first().waitFor({ timeout: 20000 });
  assert.deepEqual(await page.locator(".wb-sections .wb-section-row").evaluateAll(nodes => nodes.map(node => node.getAttribute("data-section-id"))), savedOrder, "Section order did not persist after reload");
  assert.equal((await siteFacts(page)).signature, selected.signature, "Reloading the builder lost the template design");
  step("sections add, duplicate, hide, reorder, undo/redo, delete and persist across reload");

  // 3. Design controls and direct content editing.
  await page.getByRole("button", { name: "Design", exact: true }).click();
  await page.locator('.wb-color-grid label:has-text("accent") input[type="color"]').fill("#1b7a55");
  await page.getByLabel("Heading font").selectOption("sans");
  await page.getByLabel("Button style").selectOption("pill");
  const designFacts = await siteFacts(page);
  assert.equal(designFacts.accent, "#1b7a55", "Accent colour change did not reach the preview");
  assert.ok(designFacts.className.includes("sf-heading-sans"), "Heading font change did not reach the preview");
  assert.ok(designFacts.className.includes("sf-button-pill"), "Button style change did not reach the preview");
  assert.equal(designFacts.designKey, selected.designKey, "Design edits replaced the selected template identity");

  await page.getByRole("button", { name: "Sections", exact: true }).click();
  await page.locator(".wb-preview-frame .sf-main > .sf-section").first().click();
  const heroTitle = page.locator(".wb-inspector").getByLabel("Title", { exact: true }).first();
  await heroTitle.waitFor({ timeout: 10000 });
  await heroTitle.fill("Phase Three Signature Cut");
  await page.locator(".wb-preview-frame").getByText("Phase Three Signature Cut").first().waitFor({ timeout: 10000 });
  await page.getByRole("button", { name: /Save draft/ }).click();
  await page.getByText("Draft saved.").waitFor({ timeout: 15000 });
  await page.reload();
  await page.locator(".wb-preview-frame .sf-root").waitFor({ timeout: 20000 });
  const afterDesignReload = await siteFacts(page);
  assert.equal(afterDesignReload.accent, "#1b7a55", "Accent colour did not persist after reload");
  assert.ok(afterDesignReload.className.includes("sf-button-pill"), "Button style did not persist after reload");
  assert.equal(afterDesignReload.designKey, selected.designKey, "Template identity did not survive design edits and reload");
  step("design controls, direct copy edits and reload persistence verified");

  // 3b. AI proposals must be explicit: nothing changes until the merchant approves.
  await page.getByRole("button", { name: "AI studio", exact: true }).click();
  const beforeProposal = await siteFacts(page);
  await page.getByLabel("What should change?").fill("Make the homepage feel more premium and editorial while keeping my products and contact details.");
  await page.getByRole("button", { name: /Generate proposal/ }).click();
  const proposalPanel = page.locator(".wb-proposal");
  await proposalPanel.waitFor({ timeout: 30000 });
  const proposalSummary = (await proposalPanel.locator("p").first().innerText()).trim();
  assert.ok(proposalSummary.length > 10, "AI proposal did not include a summary");
  assert.ok(await proposalPanel.getByRole("button", { name: /Apply to draft/ }).isVisible(), "AI proposal could not be approved");
  assert.equal((await siteFacts(page)).signature, beforeProposal.signature, "AI proposal changed the draft before the merchant approved it");
  await proposalPanel.getByRole("button", { name: /Apply to draft/ }).click();
  await page.getByText(/AI changes applied to your draft/).waitFor({ timeout: 20000 });
  const afterProposal = await siteFacts(page);
  assert.equal(afterProposal.designKey, selected.designKey, "Applying an AI proposal replaced the selected template");
  assert.equal(afterProposal.recipe, selected.recipe, "Applying an AI proposal changed the selected design recipe");
  // A proposal may carry its own palette, so the merchant restores their accent.
  await page.getByRole("button", { name: "Design", exact: true }).click();
  await page.locator('.wb-color-grid label:has-text("accent") input[type="color"]').fill("#1b7a55");
  await page.getByRole("button", { name: /Save draft/ }).click();
  await page.getByText("Draft saved.").waitFor({ timeout: 15000 });
  step("AI proposal stayed pending until approval and kept the selected template");

  // 4. Page management.
  const pageRows = page.locator(".wb-pages .wb-page");
  const startPages = await pageRows.count();
  await page.getByRole("button", { name: "Add page" }).click();
  const newPageForm = page.locator(".wb-new-page");
  await newPageForm.getByPlaceholder("e.g. Our services").fill("Our team");
  await newPageForm.getByLabel("Page type").selectOption("custom");
  await newPageForm.getByRole("button", { name: "Add page" }).click();
  await pageRows.nth(startPages).waitFor({ timeout: 10000 });
  assert.equal(await pageRows.count(), startPages + 1, "Adding a page did not create it");
  await page.locator(".wb-preview-frame .sf-header nav").getByRole("button", { name: "Our team" }).waitFor({ timeout: 10000 });
  await pageRows.last().getByRole("button", { name: "Duplicate page" }).click();
  assert.equal(await pageRows.count(), startPages + 2, "Duplicating a page did not create a copy");
  await pageRows.last().getByRole("button", { name: "Delete page" }).click();
  assert.equal(await pageRows.count(), startPages + 1, "Deleting a page did not remove it");
  const teamRow = pageRows.filter({ hasText: "Our team" });
  await teamRow.getByRole("button", { name: "Move page up" }).click();
  assert.ok((await pageRows.nth(startPages - 1).innerText()).includes("Our team"), "Moving a page up did not change the order");
  await teamRow.getByRole("button", { name: "Move page down" }).click();
  await teamRow.getByRole("button", { name: "Hide page" }).click();
  await page.locator(".wb-preview-frame .sf-header nav").getByRole("button", { name: "Our team" }).waitFor({ state: "detached", timeout: 10000 });
  await teamRow.getByRole("button", { name: "Show page" }).click();
  await page.locator(".wb-preview-frame .sf-header nav").getByRole("button", { name: "Our team" }).waitFor({ timeout: 10000 });
  step("pages add, duplicate, reorder, hide/show and delete verified in the preview navigation");

  // 5. Visual QA across desktop, tablet and phone inside the builder canvas.
  for (const [label, width, height] of [["builder-desktop", 1440, 900], ["builder-tablet", 768, 1024], ["builder-mobile", 390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.locator(".wb-preview-frame .sf-root").waitFor({ timeout: 15000 });
    await shot(page, label);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(overflow <= 2, `${label} has horizontal overflow of ${overflow}px`);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  step("builder canvas rendered without horizontal overflow on desktop, tablet and phone");

  // 6. Publish, storefront continuity, unpublish and revision restore.
  await page.getByRole("button", { name: /Save draft/ }).click();
  await page.getByText("Draft saved.").waitFor({ timeout: 15000 });
  await page.getByRole("button", { name: /^Publish$/ }).click();
  await page.getByText("PUBLISH REVIEW").waitFor({ timeout: 10000 });
  await page.getByRole("button", { name: /Publish now/ }).click();
  await page.getByText(/Your website is live/).waitFor({ timeout: 20000 });
  await page.getByRole("button", { name: "Domain", exact: true }).click();
  const domainNote = await page.locator(".wb-domain-note").innerText();
  const slug = domainNote.match(/\/store\/([a-z0-9-]+)/)?.[1];
  assert.ok(slug, "The builder did not show the storefront path");
  const storefrontUrl = `${APP}/store/${slug}`;
  const published = await page.context().newPage();
  await published.goto(storefrontUrl);
  await published.locator(".sf-root").waitFor({ timeout: 20000 });
  const publishedFacts = await published.evaluate(() => {
    const element = document.querySelector(".sf-root");
    return {
      designKey: element?.getAttribute("data-design-key"),
      signature: element?.getAttribute("data-design-signature"),
      recipe: element?.getAttribute("data-recipe"),
      heroLayout: element?.getAttribute("data-hero-layout"),
      accent: element.style.getPropertyValue("--sf-accent").trim(),
      nav: [...document.querySelectorAll(".sf-header nav button")].map(button => button.textContent?.trim()),
    };
  });
  assert.equal(publishedFacts.designKey, selected.designKey, "Published storefront lost the selected template");
  assert.equal(publishedFacts.signature, afterDesignReload.signature, "Published storefront design signature differs from the builder");
  assert.equal(publishedFacts.recipe, selected.recipe, "Published storefront recipe differs from the builder");
  assert.equal(publishedFacts.heroLayout, selected.heroLayout, "Published storefront hero structure differs from the builder");
  assert.equal(publishedFacts.accent, "#1b7a55", "Published storefront did not keep the merchant accent colour");
  assert.ok(publishedFacts.nav.includes("Our team"), "Published storefront is missing the page created in the builder");
  for (const [label, width, height] of [["storefront-desktop", 1440, 900], ["storefront-tablet", 768, 1024], ["storefront-mobile", 390, 844]]) {
    await published.setViewportSize({ width, height });
    await published.locator(".sf-root").waitFor({ timeout: 15000 });
    await shot(published, label);
    const overflow = await published.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(overflow <= 2, `${label} has horizontal overflow of ${overflow}px`);
  }
  await published.setViewportSize({ width: 1440, height: 900 });
  step("published storefront renders the same template design and pages as the builder, with no horizontal overflow on desktop, tablet or phone");

  await page.getByRole("button", { name: "Design", exact: true }).click();
  await page.locator('.wb-color-grid label:has-text("accent") input[type="color"]').fill("#8a2f6b");
  await page.getByRole("button", { name: /Save draft/ }).click();
  await page.getByText("Draft saved.").waitFor({ timeout: 15000 });
  await page.getByRole("button", { name: /^Publish$/ }).click();
  await page.getByRole("button", { name: /Publish now/ }).click();
  await page.getByText(/Your website is live/).waitFor({ timeout: 20000 });
  await page.getByRole("button", { name: "Revisions", exact: true }).click();
  await page.locator(".wb-inspector").getByRole("button", { name: "Restore" }).last().click();
  await page.getByText("Revision restored and published.").waitFor({ timeout: 20000 });
  await published.reload();
  await published.locator(".sf-root").waitFor({ timeout: 20000 });
  const restoredAccent = await published.locator(".sf-root").evaluate(element => element.style.getPropertyValue("--sf-accent").trim());
  assert.equal(restoredAccent, "#1b7a55", "Restoring a revision did not restore the published design");
  assert.equal(await published.locator(".sf-root").getAttribute("data-design-key"), selected.designKey, "Restoring a revision lost the template identity");
  step("revision restore republished the earlier design");

  await page.getByRole("button", { name: /Unpublish/ }).click();
  await page.getByText(/Website unpublished/).waitFor({ timeout: 15000 });
  await published.goto(storefrontUrl);
  await published.getByText(/being prepared|not available|not found/i).first().waitFor({ timeout: 15000 });
  step("unpublish removed the public storefront");
  await published.close();

  // 5b. Domain controls enforce the plan instead of pretending to connect a domain.
  await page.goto(`${APP}/merchant/website`);
  await page.getByRole("button", { name: "Domain", exact: true }).click();
  await page.getByLabel("Custom subdomain").fill(`phase-three-e2e-${stamp}`);
  await page.getByRole("button", { name: "Save domain" }).click();
  await page.getByText("Domain settings saved.").waitFor({ timeout: 15000 });
  await page.getByLabel("Custom domain").fill("phase3-e2e.invalid");
  await page.getByRole("button", { name: "Save domain" }).click();
  await page.locator(".wb-banner.is-error").getByText(/Custom domains require the Growth plan or above/).waitFor({ timeout: 15000 });
  const verifyWithoutDomain = await page.evaluate(async () => {
    const list = await (await fetch("/api/trpc/businesses.list", { credentials: "include" })).json();
    const businessId = list.result.data.json[0].id;
    const response = await fetch("/api/trpc/websiteBuilder.verifyDomain", {
      method: "POST", credentials: "include", headers: { "content-type": "application/json" },
      body: JSON.stringify({ json: { businessId } }),
    });
    return { status: response.status, body: await response.text() };
  });
  assert.equal(verifyWithoutDomain.status >= 400, true, "Domain verification succeeded without a custom domain");
  assert.ok(verifyWithoutDomain.body.includes("Add a custom domain"), `Domain verification returned an unexpected result: ${verifyWithoutDomain.body.slice(0, 200)}`);
  step("free plan saved its subdomain and refused a custom domain without inventing a connection");

  // 6. Tenant isolation: a second merchant cannot read the first merchant's site.
  const ownerBusinessId = await page.evaluate(async () => {
    const response = await fetch("/api/trpc/businesses.list", { credentials: "include" });
    return (await response.json()).result.data.json[0].id;
  });
  const rivalContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const rivalPage = await register(rivalContext, rivalEmail, "Phase Three Rival");
  await completeOnboarding(rivalPage, "Phase Three Rival Shop", "rival@example.test");
  const rivalBusinessId = await rivalPage.evaluate(async () => {
    const response = await fetch("/api/trpc/businesses.list", { credentials: "include" });
    return (await response.json()).result.data.json[0].id;
  });
  assert.notEqual(rivalBusinessId, ownerBusinessId, "Both merchants resolved to the same business");
  const queryAs = (targetPage, path, input) => targetPage.evaluate(async ({ path, input }) => {
    const response = await fetch(`/api/trpc/${path}?input=${encodeURIComponent(JSON.stringify({ json: input }))}`, { credentials: "include" });
    return response.text();
  }, { path, input });
  for (const path of ["websiteBuilder.state", "media.list", "products.list"]) {
    const body = await queryAs(rivalPage, path, { businessId: ownerBusinessId });
    assert.ok(body.includes("FORBIDDEN"), `${path} did not reject cross-business access: ${body.slice(0, 200)}`);
  }
  const reverse = await queryAs(page, "websiteBuilder.state", { businessId: rivalBusinessId });
  assert.ok(reverse.includes("FORBIDDEN"), "Owner could read another merchant's builder state");
  step("cross-business builder, media and product access is rejected");

  console.log("Phase 3 browser E2E passed: template selection survived onboarding, the builder kept the design recipe across section, page, design, save, reload, publish, unpublish and revision restore, the published storefront matched the builder, and cross-tenant access was rejected.");
} catch (error) {
  if (activePage) {
    console.error("FAILURE CONTEXT", activePage.url());
    console.error((await activePage.locator("body").innerText().catch(() => "")).slice(0, 1500));
  }
  throw error;
} finally {
  if (browser) await browser.close();
  app.kill("SIGTERM");
  mailServer.close();
}
