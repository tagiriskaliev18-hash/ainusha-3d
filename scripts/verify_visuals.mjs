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
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}` });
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
  path.join(LOCAL, 'ms-playwright', 'chromium-1254', 'chrome-win', 'chrome.exe'),
  path.join(LOCAL, 'ms-playwright', 'chromium-1243', 'chrome-win64', 'chrome.exe'),
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
]);
const WEBKIT_EXE = findExecutable([
  path.join(LOCAL, 'ms-playwright', 'webkit-2359', 'Playwright.exe'),
]);

async function collectMetrics(page) {
  return await page.evaluate(() => {
    const info = window.__app?.renderer?.info;
    return {
      ready: Boolean(window.__ready),
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      calls: info?.render?.calls ?? -1,
      triangles: info?.render?.triangles ?? -1,
      geometries: info?.memory?.geometries ?? -1,
      textures: info?.memory?.textures ?? -1,
      state: window.__ainusha?.getState?.() ?? null,
    };
  });
}

async function run() {
  const { server, url } = await startServer();
  console.log(`[VERIFY] Serving dist/ at ${url}`);
  console.log(`[VERIFY] Chrome: ${CHROME_EXE || 'not found'} | WebKit: ${WEBKIT_EXE || 'not found'}`);

  const report = { shots: [], errors: [], failedRequests: [] };

  // 1. CHROMIUM DESKTOP 1440x900 + IPHONE 390x844
  const browser = await chromium.launch({
    executablePath: CHROME_EXE,
    headless: true,
    args: [
      '--use-gl=angle',
      '--use-angle=d3d11',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--no-sandbox',
    ],
  });

  try {
    const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const page = await desktopCtx.newPage();
    page.on('pageerror', (e) => report.errors.push(`desktop:pageerror:${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error') report.errors.push(`desktop:console:${m.text()}`);
    });
    page.on('requestfailed', (req) => report.failedRequests.push(`desktop:${req.url()}`));

    await page.goto(`${url}/?dish=pelmeni&stage=pack`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 25000 });
    await page.waitForTimeout(700);

    const desktopShots = [
      { name: '01_desktop_hero_pelmeni_pack.png', fn: async () => page.evaluate(() => window.__ainusha.jump('pelmeni', 'pack')) },
      {
        name: '02_desktop_unbox_flight.png',
        fn: async () => {
          await page.evaluate(() => window.__ainusha.play('pelmeni'));
          await page.waitForTimeout(1150);
        },
      },
      { name: '03_desktop_cook_pelmeni_pot.png', fn: async () => page.evaluate(() => window.__ainusha.jump('pelmeni', 'cook')) },
      { name: '04_desktop_cook_manty_steamer.png', fn: async () => page.evaluate(() => window.__ainusha.jump('manty', 'cook')) },
      { name: '05_desktop_cook_syrniki_skillet.png', fn: async () => page.evaluate(() => window.__ainusha.jump('syrniki', 'cook')) },
      { name: '06_desktop_cook_samsa_hearth.png', fn: async () => page.evaluate(() => window.__ainusha.jump('samsa', 'cook')) },
      { name: '07_desktop_cook_lagman_kazan.png', fn: async () => page.evaluate(() => window.__ainusha.jump('lagman', 'cook')) },
      { name: '08_desktop_plated_pelmeni.png', fn: async () => page.evaluate(() => window.__ainusha.jump('pelmeni', 'plated')) },
      { name: '09_desktop_plated_syrniki.png', fn: async () => page.evaluate(() => window.__ainusha.jump('syrniki', 'plated')) },
      { name: '10_desktop_plated_samsa.png', fn: async () => page.evaluate(() => window.__ainusha.jump('samsa', 'plated')) },
      {
        name: '11_desktop_cart_drawer.png',
        fn: async () => {
          await page.evaluate(() => window.__ainusha.jump('pelmeni', 'plated'));
          await page.click('.btn-add');
          await page.waitForTimeout(200);
          await page.evaluate(() => window.__ainusha.openCart(true));
        },
      },
    ];

    for (const shot of desktopShots) {
      await shot.fn();
      if (!shot.name.includes('unbox_flight')) {
        await page.waitForTimeout(450);
      }
      const outPath = path.join(SHOTS, shot.name);
      await page.screenshot({ path: outPath });
      const metrics = await collectMetrics(page);
      report.shots.push({ name: shot.name, viewport: '1440x900', browser: 'chromium', ...metrics });
      console.log(`[SHOT] ${shot.name} | calls=${metrics.calls} tris=${metrics.triangles} overflowX=${metrics.overflowX}`);
    }
    await desktopCtx.close();

    // 2. IPHONE 390x844 (Chromium mobile emulation + touch + DPR 2)
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    const mPage = await mobileCtx.newPage();
    mPage.on('pageerror', (e) => report.errors.push(`mobile:pageerror:${e.message}`));
    mPage.on('console', (m) => {
      if (m.type() === 'error') report.errors.push(`mobile:console:${m.text()}`);
    });

    await mPage.goto(`${url}/?dish=pelmeni&stage=pack`, { waitUntil: 'networkidle' });
    await mPage.waitForFunction(() => window.__ready === true, null, { timeout: 25000 });
    await mPage.waitForTimeout(650);

    const mobileShots = [
      { name: '12_iphone_hero_pack.png', fn: async () => mPage.evaluate(() => window.__ainusha.jump('pelmeni', 'pack')) },
      { name: '13_iphone_cook_syrniki.png', fn: async () => mPage.evaluate(() => window.__ainusha.jump('syrniki', 'cook')) },
      { name: '14_iphone_plated_pelmeni.png', fn: async () => mPage.evaluate(() => window.__ainusha.jump('pelmeni', 'plated')) },
      {
        name: '15_iphone_reduced_motion.png',
        fn: async () => {
          await mPage.emulateMedia({ reducedMotion: 'reduce' });
          await mPage.goto(`${url}/?dish=manty&stage=plated&reduced=1`, { waitUntil: 'networkidle' });
          await mPage.waitForFunction(() => window.__ready === true, null, { timeout: 25000 });
        },
      },
    ];

    for (const shot of mobileShots) {
      await shot.fn();
      await mPage.waitForTimeout(450);
      await mPage.screenshot({ path: path.join(SHOTS, shot.name) });
      const metrics = await collectMetrics(mPage);
      report.shots.push({ name: shot.name, viewport: '390x844', browser: 'chromium', ...metrics });
      console.log(`[SHOT] ${shot.name} | calls=${metrics.calls} tris=${metrics.triangles} overflowX=${metrics.overflowX}`);
    }
    await mobileCtx.close();
  } finally {
    await browser.close();
  }

  // 3. WEBKIT (SAFARI ENGINE) CHECK ON IPHONE 390x844
  if (WEBKIT_EXE) {
    try {
      const wkBrowser = await webkit.launch({ executablePath: WEBKIT_EXE, headless: true });
      const wkCtx = await wkBrowser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
      });
      const wkPage = await wkCtx.newPage();
      wkPage.on('pageerror', (e) => report.errors.push(`webkit:pageerror:${e.message}`));
      await wkPage.goto(`${url}/?dish=pelmeni&stage=pack`, { waitUntil: 'networkidle' });
      await wkPage.waitForFunction(() => window.__ready === true, null, { timeout: 25000 });
      await wkPage.waitForTimeout(700);
      await wkPage.screenshot({ path: path.join(SHOTS, '16_webkit_iphone_pack.png') });
      const metrics = await collectMetrics(wkPage);
      report.shots.push({ name: '16_webkit_iphone_pack.png', viewport: '390x844', browser: 'webkit', ...metrics });
      console.log(`[SHOT] 16_webkit_iphone_pack.png | calls=${metrics.calls} overflowX=${metrics.overflowX}`);
      await wkBrowser.close();
    } catch (err) {
      console.warn(`[WARN] WebKit check skipped: ${err.message}`);
    }
  }

  fs.writeFileSync(path.join(SHOTS, 'report.json'), JSON.stringify(report, null, 2));
  console.log(`[VERIFY] Done! Errors: ${report.errors.length}, Failed requests: ${report.failedRequests.length}`);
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
