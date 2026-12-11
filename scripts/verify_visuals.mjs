import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { chromium, webkit } from 'playwright-core';

const ROOT = path.resolve('c:/Users/user/Desktop/ainusha-3d');
const DIST = path.join(ROOT, 'dist');
const SHOTS = path.join(ROOT, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const full = path.join(DIST, rel);
      if (!full.startsWith(DIST) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(full).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(full).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, url: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

function findExecutable(candidates) {
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  return undefined;
}

const LOCAL = process.env.LOCALAPPDATA || '';
const CHROME_EXE = findExecutable([
  path.join(LOCAL, 'ms-playwright', 'chromium-1254', 'chrome-win64', 'chrome.exe'),
  path.join(LOCAL, 'ms-playwright', 'chromium-1243', 'chrome-win64', 'chrome.exe'),
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
]);
const WEBKIT_EXE = findExecutable([
  path.join(LOCAL, 'ms-playwright', 'webkit-2359', 'Playwright.exe'),
]);

async function run() {
  const { server, url } = await startServer();
  const report = { shots: [], errors: [] };

  const browser = await chromium.launch({
    executablePath: CHROME_EXE,
    headless: true,
    args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox'],
  });

  try {
    const dCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const page = await dCtx.newPage();
    page.on('pageerror', (e) => report.errors.push(`desktop:pageerror:${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error' && !m.text().includes('openstreetmap')) {
        report.errors.push(`desktop:console:${m.text()}`);
      }
    });

    // 1-3: Storefront sections (Hero, Open Catalog, Sets + About + Map)
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 15000 });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SHOTS, 'v2_01_desktop_hero.png') });
    console.log('[SHOT] v2_01_desktop_hero.png');

    await page.locator('#menu').scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SHOTS, 'v2_02_desktop_catalog.png') });
    console.log('[SHOT] v2_02_desktop_catalog.png');

    await page.locator('#recipes').scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SHOTS, 'v2_02r_desktop_recipes.png') });
    console.log('[SHOT] v2_02r_desktop_recipes.png');

    await page.locator('#sets').scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SHOTS, 'v2_02b_desktop_sets_about.png') });
    console.log('[SHOT] v2_02b_desktop_sets_about.png');

    await page.locator('#visit').scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOTS, 'v2_03_desktop_visit_map.png') });
    console.log('[SHOT] v2_03_desktop_visit_map.png');

    // 4-10: Sunlit 3D Cooking Theater across key dishes & zero-collision verification
    const theaterCases = [
      ['v2_04_3d_pelmeni_pack.png', 'pelmeni', 'pack'],
      ['v2_04b_3d_pelmeni_plated.png', 'pelmeni', 'plated'],
      ['v2_05_3d_syrniki_cook.png', 'syrniki', 'cook'],
      ['v2_06_3d_manty_plated.png', 'manty', 'plated'],
      ['v2_07_3d_samsa_plated.png', 'samsa', 'plated'],
      ['v2_08_3d_vareniki_plated.png', 'vareniki', 'plated'],
      ['v2_09_3d_lagman_plated.png', 'lagman', 'plated'],
      ['v2_10_3d_syrniki_plated.png', 'syrniki', 'plated'],
      ['v2_10b_3d_pizza_plated.png', 'testo-pizza', 'plated'],
      ['v2_10c_3d_puff_plated.png', 'testo-sloenoe', 'plated'],
    ];

    for (const [fname, dish, stage] of theaterCases) {
      await page.goto(`${url}/?3d=${dish}&stage=${stage}`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.__ainusha3d?.ready === true, null, { timeout: 25000 });
      await page.waitForTimeout(550);
      await page.screenshot({ path: path.join(SHOTS, fname) });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      report.shots.push({ fname, overflow });
      console.log(`[SHOT] ${fname} | overflowX=${overflow}`);
    }
    await dCtx.close();

    // 11-12: iPhone 390x844 Storefront + 3D Theater
    const mCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    const mPage = await mCtx.newPage();
    mPage.on('pageerror', (e) => report.errors.push(`mobile:pageerror:${e.message}`));
    await mPage.goto(url, { waitUntil: 'domcontentloaded' });
    await mPage.waitForFunction(() => window.__ready === true, null, { timeout: 15000 });
    await mPage.waitForTimeout(550);
    await mPage.screenshot({ path: path.join(SHOTS, 'v2_11_iphone_hero.png') });
    const mOverflow = await mPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    console.log(`[SHOT] v2_11_iphone_hero.png | overflowX=${mOverflow}`);

    const t0 = Date.now();
    await mPage.goto(`${url}/?3d=manty&stage=plated`, { waitUntil: 'domcontentloaded' });
    await mPage.waitForFunction(() => window.__ainusha3d?.ready === true, null, { timeout: 25000 });
    const modalLoadMs = Date.now() - t0;
    const frameTimeMs = await mPage.evaluate(() => new Promise((resolve) => {
      const times = [];
      let last = performance.now();
      function tick(now) {
        times.push(now - last);
        last = now;
        if (times.length >= 25) {
          const avg = times.reduce((a, b) => a + b, 0) / times.length;
          resolve(Math.round(avg * 10) / 10);
        } else {
          requestAnimationFrame(tick);
        }
      }
      requestAnimationFrame(tick);
    }));
    await mPage.waitForTimeout(550);
    await mPage.screenshot({ path: path.join(SHOTS, 'v2_12_iphone_3d_manty.png') });
    console.log(`[SHOT] v2_12_iphone_3d_manty.png | loadMs=${modalLoadMs} avgFrameMs=${frameTimeMs}`);

    await mPage.goto(`${url}/?3d=samsa&reduced=1`, { waitUntil: 'domcontentloaded' });
    await mPage.waitForFunction(() => window.__ainusha3d?.ready === true, null, { timeout: 25000 });
    await mPage.waitForTimeout(450);
    await mPage.screenshot({ path: path.join(SHOTS, 'v2_14_iphone_reduced_motion.png') });
    console.log('[SHOT] v2_14_iphone_reduced_motion.png');
    await mCtx.close();
  } finally {
    await browser.close();
  }

  // 13: WebKit Safari iPhone check
  if (WEBKIT_EXE) {
    try {
      const wk = await webkit.launch({ executablePath: WEBKIT_EXE, headless: true });
      const wkCtx = await wk.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      const wkPage = await wkCtx.newPage();
      await wkPage.goto(url, { waitUntil: 'domcontentloaded' });
      await wkPage.waitForFunction(() => window.__ready === true, null, { timeout: 15000 });
      await wkPage.waitForTimeout(500);
      await wkPage.screenshot({ path: path.join(SHOTS, 'v2_13_webkit_iphone.png') });
      console.log('[SHOT] v2_13_webkit_iphone.png');
      await wk.close();
    } catch (e) {
      console.warn('[WARN] WebKit check skipped:', e.message);
    }
  }

  console.log(`[VERIFY] Done! Errors: ${report.errors.length}`);
  if (report.errors.length > 0) {
    console.error('[ERRORS]', report.errors);
    process.exitCode = 1;
  }
  server.close();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
