// Capture specific scroll-progress frames on desktop (quick visual iteration).
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const positions = (process.argv[2] ?? '0.87,1.0').split(',').map(Number);
const out = '.shots/frames'; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const logs = [];
page.on('console', (m) => { const t = m.text(); if ((m.type() === 'error' || m.type() === 'warning') && !t.includes('program not valid') && !t.includes('no valid shader')) logs.push(t); });
page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message));
await page.goto('http://localhost:4174/', { waitUntil: 'load' });
await page.waitForSelector('button.intro__enter:not([disabled])', { timeout: 120000 });
await page.click('button.intro__enter');
await page.waitForSelector('.chapters.is-active', { timeout: 120000 });
await new Promise((r) => setTimeout(r, 3000));
for (const p of positions) {
  await page.evaluate((progress) => { const max = document.documentElement.scrollHeight - window.innerHeight; window.scrollTo(0, progress * max); }, p);
  await new Promise((r) => setTimeout(r, 7000));
  await page.screenshot({ path: `${out}/p-${String(Math.round(p * 100)).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 72, timeout: 180000 });
}
console.log(logs.length ? logs.join('\n') : '(no errors or warnings)');
await browser.close();
