// Visual smoke test for the cinematic sequence.
// Builds a test bundle (GSAP lag smoothing off for ~1 fps software rendering), serves it on a
// private port, walks the opening → ENTER glide → scroll sequence in headless Chromium (SwiftShader),
// records console / shader errors and saves screenshots.
//
// Usage: node scripts/shoot.mjs [outDir]
import { chromium } from 'playwright';
import { mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawn, execSync } from 'node:child_process';

const out = resolve(process.argv[2] ?? '.shots');
const port = 4174;
const base = `http://localhost:${port}/`;
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

execSync('npx vite build --outDir dist-test --emptyOutDir', {
  stdio: 'ignore',
  env: { ...process.env, VITE_TEST_LAG: '1' },
});
const server = spawn('npx', ['vite', 'preview', '--outDir', 'dist-test', '--port', String(port), '--strictPort', '--bypass-lock'], {
  stdio: 'ignore',
  detached: true,
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 40; i++) {
  try {
    const res = await fetch(base);
    if (res.ok) break;
  } catch {
    await sleep(250);
  }
}

const GL_ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

async function run(name, viewport, steps) {
  const t0 = Date.now();
  const browser = await chromium.launch({ args: GL_ARGS });
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const logs = [];
  page.on('console', (msg) => {
    const text = msg.text();
    if (text.includes('useProgram: program not valid') || text.includes('no valid shader program')) return;
    if (['error', 'warning'].includes(msg.type())) logs.push(`[console.${msg.type()}] ${text}`);
  });
  page.on('pageerror', (err) => logs.push(`[pageerror] ${err.message}`));

  await page.goto(base, { waitUntil: 'load' });
  try {
    await steps(page, name, () => (Date.now() - t0) / 1000);
  } catch (err) {
    logs.push(`[test] ${err.message.split('\n')[0]}`);
    await page.screenshot({ path: `${out}/${name}-failure.jpg`, type: 'jpeg', quality: 70 }).catch(() => {});
  }
  await browser.close();
  return logs;
}

const shot = (page, file) => page.screenshot({ path: `${out}/${file}.jpg`, type: 'jpeg', quality: 72, timeout: 180000 });
const scrollToProgress = (page, p) =>
  page.evaluate((progress) => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo(0, progress * max);
  }, p);

async function desktop(page, name, elapsed) {
  await page.waitForSelector('.webgl.is-visible', { timeout: 120000 });
  console.log(`[${name}] first frame visible at ${elapsed().toFixed(1)}s`);
  await sleep(1500);
  await shot(page, `${name}-01-intro-early`);
  await page.waitForSelector('button.intro__enter:not([disabled])', { timeout: 180000 });
  console.log(`[${name}] intro ready at ${elapsed().toFixed(1)}s`);
  await sleep(2500);
  await shot(page, `${name}-02-intro-ready`);

  await page.click('button.intro__enter');
  await page.waitForSelector('.chapters.is-active', { timeout: 120000 });
  console.log(`[${name}] explore unlocked at ${elapsed().toFixed(1)}s`);
  await sleep(4000);
  await shot(page, `${name}-03-chapter01`);

  // exit transition → 01 → 02 (early / late) → 03 (early / late) → footer
  for (const p of [0.048, 0.133, 0.284, 0.351, 0.484, 0.75, 0.9, 1.0]) {
    await scrollToProgress(page, p);
    await sleep(5000);
    await shot(page, `${name}-04-scroll-${String(Math.round(p * 100)).padStart(3, '0')}`);
  }
  await page.click('.nav__item:nth-child(1)');
  await sleep(5000);
  const scrollY = await page.evaluate(() => window.scrollY);
  console.log(`[${name}] nav → back to 01, scrollY = ${scrollY}`);
  await shot(page, `${name}-05-nav-back`);
}

async function mobile(page, name, elapsed) {
  await page.waitForSelector('.webgl.is-visible', { timeout: 120000 });
  await page.waitForSelector('button.intro__enter:not([disabled])', { timeout: 180000 });
  console.log(`[${name}] intro ready at ${elapsed().toFixed(1)}s`);
  await sleep(2500);
  await shot(page, `${name}-01-intro`);
  await page.click('button.intro__enter');
  await page.waitForSelector('.chapters.is-active', { timeout: 120000 });
  await sleep(4000);
  await shot(page, `${name}-02-chapter01`);
  for (const p of [0.284, 0.75]) {
    await scrollToProgress(page, p);
    await sleep(5000);
    await shot(page, `${name}-03-scroll-${Math.round(p * 100)}`);
  }
}

const only = process.argv[3];
const results = [];
if (!only || only === 'desktop') results.push(['desktop', await run('desktop', { width: 1440, height: 900 }, desktop)]);
if (!only || only === 'mobile') results.push(['mobile', await run('mobile', { width: 390, height: 844 }, mobile)]);

for (const [name, logs] of results) {
  console.log(`--- ${name} logs ---`);
  console.log(logs.length ? logs.join('\n') : '(no errors or warnings)');
}

try {
  process.kill(-server.pid);
} catch {
  /* ignore */
}
