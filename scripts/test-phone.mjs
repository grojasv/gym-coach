// Gym Coach in emulated phones (Google Chrome through playwright-core): node scripts/test-phone.mjs
// The closest a computer gets to a real phone: an iPhone (Safari's iOS user agent, 390×844 and 375×667, DPR 3) and an
// Android (Chrome's user agent, 412×915 at DPR 2.625, and the smallest supported screen, 360×640 at DPR 3), all touch-only (no hover, no mouse, no keyboard). It runs the main
// journeys with taps: the hub, a routine and its workout, an exercise, What's new and the changelog, the language, the
// More sheet (Your data); the install help each phone gets (and Android's own install prompt); the safe areas of a notched
// phone (viewport-fit=cover, insets simulated through Chrome's DevTools protocol); the update flow and offline with a real
// service worker; the installed app (display-mode: standalone); a phone on its side (kit/turn.js); and the text made bigger.
// It cannot hear the voice, feel the wake lock or see Safari's own quirks: docs/PHONE-CHECK.md lists what only a phone can.
// Any page error or console error fails it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { serve, ROOT } from './serve.mjs';

let chromium;
try { ({ chromium } = await import('playwright-core')); } catch { console.error('playwright-core is missing: run `npm install` first'); process.exit(1); }

const ID = 'gym-coach';
const VERSION = readFileSync(join(ROOT, 'app.js'), 'utf8').match(/const VERSION = '([^']+)'/)[1];
const ROUTINE = 'micro-dosis'; // a short one: R8
const kit = JSON.parse(readFileSync(join(ROOT, 'kit/MANIFEST.json'), 'utf8'));
const KIT_STR = readFileSync(join(ROOT, 'kit/install.js'), 'utf8');
const IOS_HELP = KIT_STR.match(/installIOS: \{ es: '([^']+)'/)[1];
const OTHER_HELP = KIT_STR.match(/installOther: \{ es: '([^']+)'/)[1];

export const PHONES = {
  'iPhone 390×844': { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, ios: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1' },
  'iPhone SE 375×667': { viewport: { width: 375, height: 667 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, ios: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.7 Mobile/15E148 Safari/604.1' },
  'Android 412×915': { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true, ios: false,
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.135 Mobile Safari/537.36' },
  // The smallest supported screen (rvlabs-skeleton CONVENTIONS § 10): 360×640, upright. Below it is not tested.
  'Android 360×640': { viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, ios: false,
    userAgent: 'Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.135 Mobile Safari/537.36' },
};

let bumped = false; // the update test flips this to serve a newer sw.js
const server = await serve({ rewrite: (file, body) => (bumped && file === '/sw.js' ? body.toString().replace(/const CACHE = '([^']+)'/, "const CACHE = '$1-next'") : body) });
const URL_ = server.url;
const browser = await chromium.launch({ channel: 'chrome' });

let passed = 0, failed = 0;
async function test(name, phone, { sw = false, dark = false, text = 100 } = {}, fn) {
  const { ios, ...device } = PHONES[phone];
  const ctx = await browser.newContext({ ...device, locale: 'es-ES', colorScheme: dark ? 'dark' : 'light', serviceWorkers: sw ? 'allow' : 'block' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)\.com/.test(m.location()?.url || '')) errors.push(m.text()); });
  page.on('dialog', (d) => d.accept()); // the player's "leave the workout?" confirm
  await page.addInitScript((id) => { // muted and no intro, so every test starts on the hub
    if (sessionStorage.getItem('test.init')) return;
    sessionStorage.setItem('test.init', '1'); sessionStorage.setItem(`${id}.intro`, '1'); localStorage.setItem(`${id}.muted`, '1');
  }, ID);
  // Bigger text: the browser's default font size, as the phone's text-size setting sets it (it reaches sizes in rem and em).
  if (text !== 100) await (await ctx.newCDPSession(page)).send('Page.setFontSizes', { fontSizes: { standard: Math.round(16 * text / 100), fixed: Math.round(13 * text / 100) } });
  try {
    await fn(page, ctx, { ios });
    assert.deepEqual(errors, [], 'page errors');
    passed++;
  } catch (e) { failed++; console.error(`✗ ${name} (${phone}${dark ? ', dark' : ''}${text !== 100 ? `, text ${text} %` : ''})\n  ${e.message.split('\n').slice(0, 8).join('\n  ')}`); }
  await ctx.close();
}

// ---------- helpers ----------
async function hub(page, url = URL_) {
  await page.goto(url);
  await page.locator('.hero').waitFor();
}
const tap = async (page, sel) => { const l = page.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await l.tap(); };
// Nothing wider than the screen, nothing that leaves it sideways, and no text cut by its own box.
async function fits(page, selectors, where) {
  const bad = await page.evaluate((sels) => {
    const out = [], W = innerWidth;
    if (document.documentElement.scrollWidth > W + 1) out.push(`page is ${document.documentElement.scrollWidth}px wide, screen ${W}px`);
    for (const sel of sels) {
      const all = document.querySelectorAll(sel);
      if (!all.length) out.push(`${sel} is missing`);
      for (const e of all) {
        const r = e.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        const text = `${sel} «${e.textContent.trim().slice(0, 24)}»`;
        if (r.left < -1 || r.right > W + 1) out.push(`${text} leaves the screen (${Math.round(r.left)} to ${Math.round(r.right)})`);
        const cs = getComputedStyle(e);
        if (e.scrollWidth > e.clientWidth + 1 && cs.overflow !== 'visible' && cs.textOverflow !== 'ellipsis') out.push(`${text} is cut (${e.scrollWidth}px in ${e.clientWidth}px)`);
      }
    }
    return out;
  }, selectors);
  assert.deepEqual(bad, [], where);
}
async function onScreen(page, sel, where) {
  const r = await page.locator(sel).first().boundingBox();
  const h = page.viewportSize().height;
  assert.ok(r && r.y >= 0 && r.y + r.height <= h + 1, `${where}: ${sel} is not on screen without scrolling (${r && Math.round(r.y)}..${r && Math.round(r.y + r.height)} of ${h})`);
}
// Chrome's DevTools protocol: notch and home bar insets for env(safe-area-inset-*), and the installed app's display mode.
async function cdp(page) { return page.context().newCDPSession(page); }
async function insets(page, s) {
  try { await s.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, topMax: 59, bottom: 34, bottomMax: 34, left: 0, leftMax: 0, right: 0, rightMax: 0 } }); return true; } catch { return false; }
}

// ---------- every main screen, touch only ----------
for (const phone of Object.keys(PHONES)) for (const dark of [false, true]) {
  await test('touch only: hub, exercise, What\'s new, changelog, language, More sheet, a workout started, paused, left', phone, { dark }, async (page) => {
    await hub(page);
    assert.deepEqual(await page.evaluate(() => [matchMedia('(hover: none)').matches, matchMedia('(pointer: coarse)').matches]), [true, true], 'a phone: no hover, a finger');
    await fits(page, ['.top', '#muteBtn', '.langs button', '.hero', '.bubble', '.card.routine', '.card.routine .btn', '.foot .ver', '#installBtn'], 'hub');
    await tap(page, '.langs [data-lang=en]');
    assert.match(await page.locator('#view').innerText(), /Routines/);
    await tap(page, '.langs [data-lang=es]');
    // An exercise: open its group, tap it, back.
    await tap(page, 'details.group[data-key^="e:"] summary');
    await tap(page, 'details[open][data-key^="e:"] .card.ex');
    await page.locator('.card.detail').waitFor();
    await fits(page, ['.back', '.card.detail', '.card.detail li'], 'exercise');
    await tap(page, '.back');
    await page.locator('.hero').waitFor();
    // What's new and the changelog, from the footer.
    await tap(page, '.foot .kit-news-link');
    await page.locator('.news li').first().waitFor();
    await fits(page, ['.news li', '.news p', '.news-more a'], 'What\'s new');
    await tap(page, '.news-more a');
    await page.locator('#clog h3').first().waitFor();
    await tap(page, '.back');
    await page.waitForURL(/#\/news$/);
    await page.locator('.news li').first().waitFor();
    await tap(page, '.back');
    await page.locator('.hero').waitFor();
    // More: Your data, and closed with its ✕.
    await tap(page, '.kit-more-btn');
    await page.locator('.kit-bk-export').waitFor();
    await page.waitForTimeout(400); // the sheet slides up
    await fits(page, ['.kit-sheet', '.kit-sheet-head h2', '.kit-bk-hint', '.kit-bk-export', '.kit-bk-import'], 'More sheet');
    await onScreen(page, '.kit-bk-export', 'More sheet');
    await tap(page, '.kit-sheet-x');
    await page.locator('dialog.kit-sheet').waitFor({ state: 'detached' });
    // A workout: tap the routine, start, pause, leave.
    await page.goto(`${URL_}#/play/${ROUTINE}`);
    await page.locator('#player [data-act=start]').waitFor();
    await onScreen(page, '#player [data-act=start]', 'player start');
    await page.locator('#player [data-act=start]').tap();
    await page.locator('#player [data-act=pause]').waitFor();
    await page.waitForTimeout(500);
    await fits(page, ['.p-top', '.p-stage', '.p-controls .icon-btn'], 'player running');
    await onScreen(page, '#player [data-act=pause]', 'player running');
    await page.locator('#player [data-act=pause]').tap();
    await page.locator('#player.is-paused, .player.is-paused').waitFor();
    await page.locator('#player [data-act=exit]').first().tap();
    await page.locator('.hero').waitFor();
    assert.equal(await page.locator('body.playing').count(), 0, 'the workout is left');
  });
}

// ---------- install help: what each phone is told ----------
await test('install: the iPhone gets the Share steps (Safari cannot prompt)', 'iPhone 390×844', {}, async (page, ctx, { ios }) => {
  assert.ok(ios);
  await hub(page);
  await tap(page, '#installBtn');
  assert.equal((await page.locator('#installHelp').innerText()).trim(), IOS_HELP);
});
await test('install: Android gets the browser-menu steps, and the browser\'s own prompt when it offers one', 'Android 412×915', {}, async (page) => {
  await hub(page);
  await tap(page, '#installBtn');
  assert.equal((await page.locator('#installHelp').innerText()).trim(), OTHER_HELP);
  await page.evaluate(() => { // what Chrome on Android fires when the app can be installed
    const e = new Event('beforeinstallprompt', { cancelable: true });
    e.prompt = () => { window.__prompted = true; };
    e.userChoice = Promise.resolve({ outcome: 'accepted' });
    window.dispatchEvent(e);
  });
  await tap(page, '#installBtn');
  assert.equal(await page.evaluate(() => window.__prompted), true, 'the install button opens Chrome\'s own prompt');
});

// ---------- the installed app ----------
// Chrome cannot emulate display-mode, so each phone says it the way it does when the app runs from the home screen:
// Safari sets navigator.standalone; Chrome on Android answers (display-mode: standalone).
for (const phone of ['iPhone 390×844', 'Android 412×915']) {
  await test('installed (opened from the home screen): no install button, the app as in the browser', phone, {}, async (page, ctx, { ios }) => {
    await page.addInitScript((ios) => {
      if (ios) { Object.defineProperty(navigator, 'standalone', { value: true }); return; }
      const mm = window.matchMedia.bind(window);
      window.matchMedia = (q) => mm(/display-mode:\s*standalone/.test(q) ? '(min-width: 0px)' : q); // a real list that matches
    }, ios);
    await hub(page);
    assert.equal(await page.locator('#installBtn').count(), 0, 'no install button once installed');
    assert.ok(await page.locator('.foot .kit-ver-name').isVisible());
    await tap(page, '.card.routine');
    await page.locator('#player [data-act=start]').waitFor();
  });
}

// ---------- safe areas: a notch on top, a home bar below ----------
await test('safe areas: with viewport-fit=cover nothing sits under the notch or the home bar', 'iPhone 390×844', {}, async (page) => {
  assert.match(readFileSync(join(ROOT, 'index.html'), 'utf8'), /name="viewport" content="[^"]*viewport-fit=cover/);
  const s = await cdp(page);
  const ok = await insets(page, s);
  await hub(page);
  if (!ok) { console.log('  (this Chrome cannot simulate insets: checked the CSS only)'); return; }
  const env = await page.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)'; document.body.append(d); const c = getComputedStyle(d); const r = [c.paddingTop, c.paddingBottom]; d.remove(); return r; });
  assert.deepEqual(env, ['59px', '34px'], 'the insets are simulated');
  const brand = await page.locator('.brand').boundingBox();
  assert.ok(brand.y >= 59, `the header clears the notch (brand at ${brand.y})`);
  await page.goto(`${URL_}#/play/${ROUTINE}`);
  await page.locator('#player [data-act=start]').waitFor();
  const x = await page.locator('#player [data-act=exit]').boundingBox();
  assert.ok(x.y >= 59, `the player's ✕ clears the notch (at ${x.y})`);
  const go = await page.locator('#player [data-act=start]').boundingBox();
  assert.ok(go.y + go.height <= 844 - 34 + 1, `Start clears the home bar (ends at ${go.y + go.height})`);
  await page.goto(URL_);
  await page.locator('.hero').waitFor();
  await tap(page, '.kit-more-btn');
  const sheet = await page.locator('.kit-sheet').evaluate((e) => getComputedStyle(e).paddingBottom);
  assert.equal(sheet, '34px', 'the More sheet keeps clear of the home bar');
});

// ---------- a phone on its side (kit/turn.js) ----------
for (const [phone, w, h] of [['Android 412×915', 915, 412], ['Android 360×640', 640, 360]]) {
  await test('turn: on its side the phone shows El Titán and one sentence, and the workout waits', phone, {}, async (page) => {
    await hub(page);
    await page.goto(`${URL_}#/play/${ROUTINE}`);
    await page.locator('#player [data-act=start]').tap();
    await page.locator('#player .secs').waitFor();
    const secs = () => page.locator('#player .secs').innerText();
    await page.setViewportSize({ width: w, height: h });
    await page.locator('.kit-turn[open] .kit-turn-mascot svg').waitFor();
    assert.ok((await page.locator('.kit-turn p').innerText()).trim(), 'the sentence');
    const before = await secs();
    await page.waitForTimeout(2500);
    assert.equal(await secs(), before, 'the clock stands still');
    await page.setViewportSize({ width: h, height: w });
    await page.locator('.kit-turn').waitFor({ state: 'detached' });
    await page.waitForFunction((b) => document.querySelector('#player .secs').innerText !== b, before); // and it goes on by itself
    assert.equal(await page.locator('#player.is-paused').count(), 0, 'nothing to tap to go on');
    await fits(page, ['.p-top', '.p-stage', '.p-controls .icon-btn'], 'player running upright again');
  });
}

// ---------- bigger text ----------
for (const [phone, text] of [['Android 360×640', 130], ['iPhone 390×844', 160]]) {
  await test('bigger text: nothing cut off on the hub, an exercise, the player and the More sheet', phone, { text }, async (page) => {
    await hub(page);
    await fits(page, ['.top', '#muteBtn', '.langs button', '.bubble', '.card.routine', '.card.routine h3', '.chip', '.card.routine .btn', '.foot .ver', '#installBtn'], 'hub');
    await page.goto(`${URL_}#/ex/cuelgue-activo`);
    await page.locator('.card.detail').waitFor();
    await fits(page, ['.card.detail', '.card.detail li'], 'exercise');
    await page.goto(`${URL_}#/play/${ROUTINE}`);
    await page.locator('#player [data-act=start]').waitFor();
    await fits(page, ['.p-top', '.p-title', '.p-controls .btn'], 'player start');
    await page.goto(URL_);
    await page.locator('.hero').waitFor();
    await tap(page, '.kit-more-btn');
    await page.locator('.kit-bk-export').waitFor();
    await fits(page, ['.kit-sheet', '.kit-bk-export', '.kit-bk-import'], 'More sheet');
  });
}

// ---------- updates and offline, in the phones ----------
const newWorker = (page) => page.waitForFunction((v) => navigator.serviceWorker.controller && caches.keys().then((k) => k.includes(v)), `${ID}-${VERSION}-next`, { timeout: 8000, polling: 200 });
for (const phone of ['iPhone 390×844', 'Android 412×915']) {
  await test('updates: none during a workout, one reload after it, then offline works', phone, { sw: true }, async (page, ctx) => {
    bumped = false;
    await hub(page);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 8000 });
    assert.deepEqual(await page.evaluate(() => caches.keys()), [`${ID}-${VERSION}`]);
    await page.evaluate(() => { window.__same = 1; });
    await page.goto(`${URL_}#/play/${ROUTINE}`);
    await page.locator('#player [data-act=start]').tap();
    await page.locator('#player [data-act=pause]').waitFor();
    bumped = true; // a release comes out; the phone comes back to the app mid-set
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await newWorker(page);
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => window.__same), 1, 'no reload while the player is open');
    const reloaded = page.waitForEvent('load', { timeout: 5000 });
    await page.locator('#player [data-act=exit]').first().tap();
    await reloaded;
    await page.locator('.hero').waitFor();
    assert.equal(await page.evaluate(() => window.__same), undefined, 'reloaded once the workout was left');
    bumped = false;
    await ctx.setOffline(true);
    await page.reload();
    await page.locator('.card.routine').first().waitFor();
    await page.goto(`${URL_}#/play/${ROUTINE}`);
    await page.locator('#player [data-act=start]').waitFor();
    await ctx.setOffline(false);
  });
}

await browser.close();
await server.close();
console.log(`test-phone: ${passed} passed${failed ? `, ${failed} FAILED` : ''} (kit ${kit.kit})`);
if (failed) process.exit(1);
