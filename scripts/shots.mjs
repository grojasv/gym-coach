// Phone screenshots of the app for the README: node scripts/shots.mjs [outDir]   (npm run shots)
// El Titán's intro, the routines hub and a timed set of the warm-up, at 390 × 844 (deviceScaleFactor 3), English UI,
// light theme, no seasonal costume, from this copy; then frames them into docs/phones.png (scripts/frame.mjs, the
// skeleton's). The single shots stay in outDir (default: a temporary folder) to look at. Look at docs/phones.png after.
import { chromium } from 'playwright-core';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { serve, ROOT } from './serve.mjs';
import { frame } from './frame.mjs';

const out = process.argv[2] || mkdtempSync(join(tmpdir(), 'gym-coach-shots-'));
const server = await serve();
const browser = await chromium.launch({ channel: 'chrome' });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, locale: 'en-GB', colorScheme: 'light', hasTouch: true, isMobile: true, serviceWorkers: 'block' });
const page = await ctx.newPage();
// English, What's new already seen (so the hub shows no "new" card). Headless Chrome plays no sound, so 🔊 shows on.
await page.addInitScript(() => {
  if (localStorage.getItem('gym-coach.lang')) return;
  localStorage.setItem('gym-coach.lang', 'en'); localStorage.setItem('gym-coach.newsSeen', '9999');
});
// A real phone has a status bar on top; the frame's camera pill stands for it, so leave it room.
const shot = async (name) => {
  await page.addStyleTag({ content: '.top { padding-top: 40px !important; } .player { padding-top: 40px !important; }' });
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(out, `${name}.png`) });
};
const url = `${server.url}?season=none`;

await page.goto(`${url}&intro`); await page.waitForTimeout(1100); // El Titán has landed and the title is in
await shot('1-intro');
await page.goto(`${url}#/`); await page.locator('.hero').waitFor();
await page.waitForFunction(() => !document.querySelector('.fx-intro'));
await page.evaluate(() => { document.querySelector('.hero .bubble').textContent = 'Nobody starts with the roof, Titan! Basics first.'; });
await page.waitForTimeout(1200); // the hub's entrance is over
await shot('2-hub');
await page.goto(`${url}#/play/ct-despertar`);
await page.locator('#player [data-act=start]').click();
await page.locator('#player [data-act=skip]').click(); // the first timed set
await page.locator('#player .timer').waitFor();
await page.waitForTimeout(600); // the step's entrance is over
await page.evaluate(() => { document.querySelector('#player .bubble').textContent = 'On all fours, hands under your shoulders.'; });
await shot('3-workout');

await browser.close(); await server.close();
await frame(join(ROOT, 'docs', 'phones.png'), ['1-intro', '2-hub', '3-workout'].map((n) => ({ file: join(out, `${n}.png`) })));
console.log(`docs/phones.png (single shots in ${out})`);
