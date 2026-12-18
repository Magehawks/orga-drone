import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const HIDE_CHROME = `
  ::-webkit-scrollbar { width: 0 !important; height: 0 !important; }
  * { scrollbar-width: none !important; }
`;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function cinematicMove(page, x, y, steps = 18) {
  await page.mouse.move(x, y, { steps });
}

async function recordClip(browser, baseUrl, outFile, viewport, run) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    colorScheme: "dark",
    recordVideo: { dir: path.dirname(outFile), size: viewport },
    locale: "en-US",
  });
  const page = await context.newPage();
  await page.addInitScript(() => {
    document.documentElement.setAttribute("data-theme", "dark");
  });
  await page.goto(`${baseUrl}/lang/en`, { waitUntil: "domcontentloaded" });
  await page.goto(`${baseUrl}/theme/dark`, { waitUntil: "domcontentloaded" });
  const originalGoto = page.goto.bind(page);
  page.goto = async (url, options) => {
    const response = await originalGoto(url, options);
    await sanitize(page);
    return response;
  };
  await run(page);
  const video = page.video();
  await context.close();
  if (!video) {
    throw new Error(`No video recorded for ${outFile}`);
  }
  const recorded = await video.path();
  fs.renameSync(recorded, outFile);
}

async function sanitize(page) {
  await page.addStyleTag({ content: HIDE_CHROME });
  await page.evaluate(() => {
    document.querySelectorAll("dt").forEach((node) => {
      if ((node.textContent || "").trim().toLowerCase() === "path") {
        const row = node.parentElement;
        if (row) row.style.display = "none";
      }
    });
  });
}

async function shot(page, file) {
  await sanitize(page);
  await page.screenshot({ path: file, type: "png" });
}

export async function captureAll({ baseUrl, outDir, manifest }) {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({
    headless: true,
    args: ["--autoplay-policy=no-user-gesture-required"],
  });
  const landscape = { width: 1920, height: 1080 };
  const vertical = { width: 1080, height: 1920 };

  try {
    await recordClip(
      browser,
      baseUrl,
      path.join(outDir, "organize.webm"),
      landscape,
      async (page) => {
        await page.goto(`${baseUrl}/browse`, { waitUntil: "domcontentloaded" });
        await page.waitForSelector(".browse-layout, .media-grid, #filter-form", { timeout: 20000 });
        await sanitize(page);
        await sleep(900);
        await cinematicMove(page, 420, 280);
        await page.selectOption('select[name="kind"]', "video");
        await sleep(400);
        await page.click('#filter-form button[type="submit"], #filter-form .cta, #filter-form button');
        await page.waitForLoadState("domcontentloaded");
        await sleep(800);
        await page.goto(`${baseUrl}/browse?gps=yes`, { waitUntil: "domcontentloaded" });
        await sleep(700);
        const ask = page.locator('input[name="ask"]');
        if (await ask.count()) {
          await ask.click();
          await ask.fill("videos");
          await sleep(500);
          await ask.press("Enter");
          await page.waitForLoadState("domcontentloaded");
          await sleep(900);
        }
        const card = page.locator(".media-grid .card a, .card-main").first();
        if (await card.count()) {
          await card.hover();
          await sleep(400);
          await card.click();
          await page.waitForLoadState("domcontentloaded");
          await sanitize(page);
          await sleep(1200);
        }
        await shot(page, path.join(outDir, "organize-detail.png"));
      },
    );

    await recordClip(
      browser,
      baseUrl,
      path.join(outDir, "explore.webm"),
      landscape,
      async (page) => {
        await page.goto(`${baseUrl}/map`, { waitUntil: "domcontentloaded" });
        await sanitize(page);
        await page.waitForSelector("#world-map", { timeout: 20000 });
        const hidePlaces = page.locator("#hide-places");
        if (await hidePlaces.count()) {
          await hidePlaces.check();
        }
        await sleep(4500);
        const map = page.locator("#world-map");
        const box = await map.boundingBox();
        if (box) {
          await cinematicMove(page, box.x + box.width * 0.5, box.y + box.height * 0.45, 20);
          await page.mouse.wheel(0, 500);
          await sleep(900);
        }
        const marker = page.locator(".leaflet-marker-icon, .marker-cluster").first();
        if (await marker.count()) {
          await marker.click({ force: true });
          await sleep(1000);
        }
        await shot(page, path.join(outDir, "explore-map.png"));
        const videoId = manifest.first_video_id;
        await page.goto(`${baseUrl}/media/${videoId}?tab=flight`, { waitUntil: "domcontentloaded" });
        await sleep(800);
        const locationTab = page.locator("#detail-tab-location");
        if (await locationTab.count()) {
          await locationTab.click();
          await sleep(1800);
        }
        await shot(page, path.join(outDir, "explore-detail.png"));
        await sleep(1600);
      },
    );

    await recordClip(
      browser,
      baseUrl,
      path.join(outDir, "create.webm"),
      landscape,
      async (page) => {
        await page.goto(`${baseUrl}/studio/projects`, { waitUntil: "domcontentloaded" });
        await page.waitForSelector(".studio-gallery, h1", { timeout: 20000 });
        await sanitize(page);
        await sleep(800);
        await shot(page, path.join(outDir, "create-gallery.png"));
        const project = page.locator(".studio-gallery-card .card-main").first();
        if (await project.count()) {
          await project.click();
        } else {
          await page.goto(`${baseUrl}/studio`, { waitUntil: "domcontentloaded" });
        }
        await page.waitForSelector("#studio-root", { timeout: 20000 });
        await sleep(1200);
        const clip = page.locator("[data-select-clip]").first();
        if (await clip.count()) {
          await clip.click();
          await sleep(700);
        }
        const imageTab = page.locator("#inspector-tab-image");
        if (await imageTab.count()) {
          await imageTab.click();
          await sleep(500);
          const warmth = page.locator("#inspector-image-warmth");
          if (await warmth.count()) {
            await warmth.fill("18");
            await warmth.dispatchEvent("input");
            await warmth.dispatchEvent("change");
            await sleep(600);
          }
          const contrast = page.locator("#inspector-image-contrast");
          if (await contrast.count()) {
            await contrast.fill("12");
            await contrast.dispatchEvent("input");
            await contrast.dispatchEvent("change");
            await sleep(700);
          }
        }
        await shot(page, path.join(outDir, "create-studio.png"));
        const play = page.locator('[data-transport="toggle"]');
        if (await play.count()) {
          await play.click();
          await sleep(2800);
          await play.click();
        }
        const zoomIn = page.locator("#studio-timeline-zoom-in");
        if (await zoomIn.count()) {
          await zoomIn.click();
          await sleep(400);
          await zoomIn.click();
          await sleep(600);
        }
        const story = page.locator("#studio-context-story");
        if (await story.count()) {
          await story.click();
          await sleep(500);
        }
        await shot(page, path.join(outDir, "create-timeline.png"));
        await sleep(700);
      },
    );

    await recordClip(
      browser,
      baseUrl,
      path.join(outDir, "organize-vertical.webm"),
      vertical,
      async (page) => {
        await page.goto(`${baseUrl}/browse?gps=yes`, { waitUntil: "domcontentloaded" });
        await sanitize(page);
        await sleep(1200);
        const ask = page.locator('input[name="ask"]');
        if (await ask.count()) {
          await ask.fill("videos");
          await sleep(500);
        }
        await page.mouse.wheel(0, 280);
        await sleep(1400);
      },
    );
    await recordClip(
      browser,
      baseUrl,
      path.join(outDir, "explore-vertical.webm"),
      vertical,
      async (page) => {
        await page.goto(`${baseUrl}/map`, { waitUntil: "domcontentloaded" });
        await sanitize(page);
        const hidePlaces = page.locator("#hide-places");
        if (await hidePlaces.count()) await hidePlaces.check();
        await page.waitForSelector("#world-map", { timeout: 20000 });
        await sleep(3500);
        await page.goto(`${baseUrl}/media/${manifest.first_video_id}?tab=flight`, {
          waitUntil: "domcontentloaded",
        });
        await sanitize(page);
        const locationTab = page.locator("#detail-tab-location");
        if (await locationTab.count()) await locationTab.click();
        await sleep(1800);
      },
    );
    await recordClip(
      browser,
      baseUrl,
      path.join(outDir, "create-vertical.webm"),
      vertical,
      async (page) => {
        await page.goto(`${baseUrl}/studio`, { waitUntil: "domcontentloaded" });
        await sanitize(page);
        await page.waitForSelector("#studio-root", { timeout: 20000 });
        await sleep(800);
        const clip = page.locator("[data-select-clip]").first();
        if (await clip.count()) await clip.click();
        const imageTab = page.locator("#inspector-tab-image");
        if (await imageTab.count()) {
          await imageTab.click();
          await sleep(400);
        }
        const play = page.locator('[data-transport="toggle"]');
        if (await play.count()) {
          await play.click();
          await sleep(1800);
        }
        await sleep(600);
      },
    );

    // Stills for Ken Burns plates.
    const stillContext = await browser.newContext({
      viewport: landscape,
      deviceScaleFactor: 1,
      colorScheme: "dark",
      locale: "en-US",
    });
    const stillPage = await stillContext.newPage();
    await stillPage.goto(`${baseUrl}/lang/en`);
    await stillPage.goto(`${baseUrl}/theme/dark`);
    const stills = [
      ["home", "/"],
      ["browse", "/browse"],
      ["browse-videos", "/browse?kind=video"],
      ["map", "/map"],
      ["studio", "/studio"],
    ];
    for (const [name, route] of stills) {
      await stillPage.goto(`${baseUrl}${route}`, { waitUntil: "domcontentloaded" });
      if (route === "/map") {
        await sleep(2200);
      } else {
        await sleep(700);
      }
      await shot(stillPage, path.join(outDir, `${name}.png`));
    }
    await stillContext.close();

    const verticalContext = await browser.newContext({
      viewport: vertical,
      deviceScaleFactor: 1,
      colorScheme: "dark",
      locale: "en-US",
    });
    const verticalPage = await verticalContext.newPage();
    await verticalPage.goto(`${baseUrl}/lang/en`);
    await verticalPage.goto(`${baseUrl}/theme/dark`);
    for (const [name, route] of [
      ["browse-vertical", "/browse"],
      ["map-vertical", "/map"],
      ["studio-vertical", "/studio"],
    ]) {
      await verticalPage.goto(`${baseUrl}${route}`, { waitUntil: "domcontentloaded" });
      await sleep(route === "/map" ? 2200 : 800);
      await shot(verticalPage, path.join(outDir, `${name}.png`));
    }
    await verticalContext.close();
  } finally {
    await browser.close();
  }
}

const isDirect = process.argv[1] && path.basename(process.argv[1]) === "capture.mjs";
if (isDirect) {
  const baseUrl = process.env.MARKETING_BASE_URL;
  const outDir = process.env.MARKETING_CAPTURE_DIR;
  const manifestPath = process.env.MARKETING_MANIFEST;
  if (!baseUrl || !outDir || !manifestPath) {
    throw new Error("MARKETING_BASE_URL, MARKETING_CAPTURE_DIR and MARKETING_MANIFEST are required");
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  await captureAll({ baseUrl, outDir, manifest });
}
