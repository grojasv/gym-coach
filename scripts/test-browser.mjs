// Gym Coach in a real browser (Google Chrome through playwright-core): node scripts/test-browser.mjs
// Needs `npm install` once (dev tooling only: the app itself has no dependencies) and Google Chrome.
// Adapted from rvlabs-skeleton's: the app loads with no page errors, the intro (plays, never flashes the hub, a tap skips
// it, no replay in the same session, ?intro, reduced motion, not on a deep link), the language switch, the hub, an
// exercise page and the player (start screen, start, pause, leave), the footer, What's new and the changelog, the update
// flow with a real service worker (no reload on the first install, none during a workout, one after it) and offline,
// and that nothing is cut off at the smallest supported screen and above (360×640, 390×844, 412×915, sideways 640×360 and
// 844×390, light and dark; text at 130 % on 360×640 and 160 % on 390×844), and that El Titán's seasonal hat is never cut
// off and never covers a control on the hub, the intro and every player screen.
// Any page error or console error fails it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { serve, ROOT } from './serve.mjs';

let chromium;
try { ({ chromium } = await import('playwright-core')); } catch { console.error('playwright-core is missing: run `npm install` first'); process.exit(1); }

const ID = 'gym-coach'; // storage prefix, intro key and cache name
const VERSION = readFileSync(join(ROOT, 'app.js'), 'utf8').match(/const VERSION = '([^']+)'/)[1];
const routines = JSON.parse(readFileSync(join(ROOT, 'data/routines.json'), 'utf8'));
const exercises = JSON.parse(readFileSync(join(ROOT, 'data/exercises.json'), 'utf8'));
const news = JSON.parse(readFileSync(join(ROOT, 'data/news.json'), 'utf8'));
const lines = JSON.parse(readFileSync(join(ROOT, 'data/lines.json'), 'utf8'));
const ROUTINE = routines[0].id, EXERCISE = Object.keys(exercises)[0];
let bumped = false; // the update test flips this to serve a newer sw.js
const server = await serve({ rewrite: (file, body) => (bumped && file === '/sw.js' ? body.toString().replace(/const CACHE = '([^']+)'/, "const CACHE = '$1-next'") : body) });
const URL_ = server.url;
const browser = await chromium.launch({ channel: 'chrome' });

let passed = 0, failed = 0;
// text: the player's text size in per cent (130 = 130 %): the browser's default font size, as a phone's text-size setting sets it.
async function test(name, { width = 390, height = 844, dark = false, motion = 'no-preference', sw = false, text = 100 } = {}, fn) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: dark ? 'dark' : 'light', reducedMotion: motion, locale: 'es-ES', hasTouch: true, serviceWorkers: sw ? 'allow' : 'block' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)\.com/.test(m.location()?.url || '')) errors.push(m.text()); });
  page.on('dialog', (d) => d.accept()); // the player's "leave the workout?" confirm
  // The player's voice is muted, so the test makes no noise (gym-coach.muted is the player's own key).
  // The first-paint probe records what the first frame would show.
  await page.addInitScript((id) => {
    if (!sessionStorage.getItem('test.init')) { sessionStorage.setItem('test.init', '1'); localStorage.setItem(`${id}.muted`, '1'); }
    requestAnimationFrame(() => {
      const top = document.querySelector('.top');
      window.__firstFrame = { intro: document.documentElement.classList.contains('kit-intro'), hubShown: !!top && getComputedStyle(top).visibility !== 'hidden' };
    });
  }, ID);
  if (text !== 100) await (await ctx.newCDPSession(page)).send('Page.setFontSizes', { fontSizes: { standard: Math.round(16 * text / 100), fixed: Math.round(13 * text / 100) } });
  try {
    await fn(page, ctx);
    assert.deepEqual(errors, [], 'page errors');
    passed++;
  } catch (e) { failed++; console.error(`✗ ${name} (${width}×${height}${dark ? ' dark' : ''}${text !== 100 ? ` text ${text} %` : ''})\n  ${e.message.split('\n').slice(0, 8).join('\n  ')}`); }
  await ctx.close();
}

// ---------- helpers ----------
const introOn = (page) => page.locator('.fx-intro').count();
async function hub(page, url = URL_) { // open the app and wait until the intro (if any) is over
  await page.goto(url);
  await page.locator('.hero').waitFor();
  await page.waitForFunction(() => !document.querySelector('.fx-intro') && !document.documentElement.classList.contains('kit-intro'), null, { timeout: 4000 });
}
const playing = (page) => page.evaluate(() => document.documentElement.classList.contains('kit-intro'));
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
        if (!r.width || !r.height) continue; // hidden at this size (a closed group)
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
// The main action is on screen without scrolling.
async function onScreen(page, sel, where) {
  const r = await page.locator(sel).first().boundingBox();
  const h = page.viewportSize().height;
  assert.ok(r && r.y >= 0 && r.y + r.height <= h + 1, `${where}: ${sel} is not on screen without scrolling (${r && Math.round(r.y)}..${r && Math.round(r.y + r.height)} of ${h})`);
}
const SHELL = ['.top', '.brand', '.langs button', '.foot', '.foot .ver'];
// The smallest supported screen (rvlabs-skeleton CONVENTIONS § 10): 360×640 portrait and 640×360 sideways; below it is not tested.
const SIZES = [[360, 640], [390, 844], [412, 915], [640, 360], [844, 390]];

// ---------- every screen at every size, light and dark, and with bigger text ----------
async function everyScreen(page) {
  await hub(page);
  await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
  await fits(page, [...SHELL, '.hero', '.mascot', '.bubble', '.card.routine', '.card.routine .btn', '.chip', '.card.ex', 'details.group summary', '#installBtn'], 'hub');
  await page.goto(`${URL_}#/ex/${EXERCISE}`);
  await page.locator('.card.detail').waitFor();
  await fits(page, [...SHELL, '.back', '.card.detail', '.card.detail h2, .card.detail h3', '.card.detail li'], 'exercise');
  await page.goto(`${URL_}#/news`);
  await page.locator('.news li').first().waitFor();
  await fits(page, [...SHELL, '.foot .ver a', '.back', '.news li', '.news p', '.news-more a'], 'What\'s new');
  await page.locator('.news-more a').click();
  await page.locator('#clog h3').first().waitFor();
  await fits(page, [...SHELL, '#clog', '#clog h3', '#clog li'], 'changelog');
  await page.goto(`${URL_}#/play/${ROUTINE}`);
  await page.locator('#player [data-act=start]').waitFor();
  await fits(page, ['.p-top', '.p-label', '.p-title', '.p-meta', '.p-list li', '.p-controls .btn'], 'player start');
  await onScreen(page, '#player [data-act=start]', 'player start');
  await page.locator('#player [data-act=start]').click();
  await page.locator('#player [data-act=pause]').waitFor();
  await page.waitForTimeout(500); // the step's entrance (fx.js, about 0.4 s) scales things up on purpose
  await fits(page, ['.p-top', '.p-stage', '.p-phase', '.p-controls .icon-btn'], 'player running');
  await onScreen(page, '#player [data-act=pause]', 'player running');
}
for (const [width, height] of SIZES) for (const dark of [false, true]) {
  await test('screens fit: hub (groups open), exercise, What\'s new, changelog, player start, player running', { width, height, dark }, everyScreen);
}
await test('text at 130 % on the smallest screen: screens fit', { width: 360, height: 640, text: 130 }, everyScreen);
await test('text at 160 % on 390×844: screens fit', { width: 390, height: 844, text: 160 }, everyScreen);

// ---------- the intro ----------
await test('intro: plays on open, a tap skips it, no replay in the session, ?intro forces it, the hub works after', {}, async (page) => {
  await page.goto(URL_);
  await page.locator('.fx-intro').waitFor();
  assert.ok(await page.evaluate((id) => sessionStorage.getItem(`${id}.intro`), ID), 'the intro marks the session');
  const first = await page.evaluate(() => window.__firstFrame);
  assert.ok(first.intro && !first.hubShown, `the first frame hides the hub (${JSON.stringify(first)})`);
  assert.equal(await page.locator('.top').evaluate((e) => getComputedStyle(e).visibility), 'hidden', 'the hub is hidden under the intro');
  await page.waitForTimeout(150);
  await page.mouse.click(30, 700); // a tap anywhere
  await page.locator('.fx-intro').waitFor({ state: 'detached', timeout: 600 });
  assert.ok(!(await playing(page)), 'a tap shows the hub');
  assert.equal(await page.locator('.top').evaluate((e) => getComputedStyle(e).visibility), 'visible');
  await page.reload();
  await page.locator('.hero').waitFor();
  await page.waitForTimeout(200);
  assert.equal(await introOn(page), 0, 'a reload in the same session does not replay it');
  await page.goto(`${URL_}?intro`);
  await page.locator('.fx-intro').waitFor();
  await page.waitForFunction(() => !document.querySelector('.fx-intro'), null, { timeout: 3000 }); // it ends by itself, in about 2 s
  await page.locator('.card.routine').first().click(); // nothing left on top of the hub
  await page.locator('#player [data-act=start]').waitFor();
});
await test('intro: never on a deep link', {}, async (page) => {
  await page.goto(`${URL_}#/ex/${EXERCISE}`);
  await page.locator('.card.detail').waitFor();
  await page.waitForTimeout(200);
  assert.equal(await introOn(page), 0, 'no intro outside the hub');
  assert.ok(!(await playing(page)), 'the deep link is not hidden');
  // Kit 1.2: only a decided intro marks the session, so opening on a deep link leaves the hub free to play it once.
  assert.equal(await page.evaluate((id) => sessionStorage.getItem(`${id}.intro`), ID), null, 'a deep link does not use up the intro');
  await page.goto(`${URL_}?again`);
  await page.locator('.fx-intro').waitFor();
  await hub(page, `${URL_}?again2`);
  await page.waitForTimeout(200);
  assert.equal(await introOn(page), 0, 'and then no replay in the same session');
});
await test('reduced motion: no intro, even with ?intro', { motion: 'reduce' }, async (page) => {
  await page.goto(`${URL_}?intro`);
  await page.locator('.hero').waitFor();
  await page.waitForTimeout(200);
  assert.equal(await introOn(page), 0, 'no intro with reduced motion');
  assert.ok(!(await playing(page)), 'nothing hidden with reduced motion');
});

// ---------- languages ----------
await test('languages: ES from the phone, EN and CA by tap, remembered', {}, async (page) => {
  await hub(page);
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'es', 'Spanish from the phone\'s language');
  assert.match(await page.locator('#view').innerText(), /Rutinas/);
  await page.locator('.langs [data-lang=en]').click();
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
  assert.match(await page.locator('#view').innerText(), /Routines/);
  assert.match(await page.locator('.foot').innerText(), /Not medical advice/);
  assert.ok(await page.locator('.langs [data-lang=en]').evaluate((b) => b.classList.contains('active')), 'the EN button is marked');
  await page.reload();
  await page.locator('.hero').waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'en', 'the choice is remembered');
  await page.locator('.langs [data-lang=ca]').click();
  assert.match(await page.locator('#view').innerText(), /Rutines/);
  assert.equal(await page.evaluate((id) => JSON.parse(localStorage.getItem(`${id}.lang`)), ID), 'ca'); // kit/i18n.js saves it as JSON (a raw string from before reads too)
  await page.evaluate((id) => localStorage.setItem(`${id}.lang`, 'en'), ID); // as saved by 0.17.0 and before: a plain string
  await page.reload();
  await page.locator('.hero').waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'en', 'a choice saved by an older version still counts');
});

// ---------- the main screens ----------
await test('hub, exercise and player: open, start, pause, leave', {}, async (page) => {
  await hub(page);
  await page.locator('.langs [data-lang=en]').click();
  assert.ok(await page.locator('.card.routine').count() > 0, 'the hub lists routines');
  await page.locator('.card.ex').first().evaluate((a) => a.closest('details').open = true);
  await page.locator('.card.ex').first().click();
  await page.locator('.card.detail').waitFor();
  assert.match(page.url(), /#\/ex\//);
  await page.locator('.back').click();
  await page.locator('.hero').waitFor();
  await page.goto(`${URL_}#/play/${ROUTINE}`);
  await page.locator('#player [data-act=start]').waitFor();
  assert.ok(await page.locator('body.playing').count(), 'the player is open');
  await page.locator('#player [data-act=start]').click();
  await page.locator('#player [data-act=pause]').click();
  await page.locator('#player [data-act=exit]').click(); // the confirm is accepted
  await page.locator('.hero').waitFor();
  assert.equal(await page.locator('body.playing').count(), 0, 'leaving the workout closes the player');
});
await test('footer: version, What\'s new, changelog, RV Labs link, install help', {}, async (page) => {
  await hub(page);
  assert.ok((await page.locator('.foot .ver').innerText()).includes(`v${VERSION}`), 'the footer shows the version');
  assert.equal(await page.locator('.foot .ver a.lab').getAttribute('href'), 'https://rvlabs.app/');
  assert.equal(await page.locator('.news-card').count(), 0, 'a first visit has no news to show');
  assert.equal(await page.locator('.foot .kit-dot').count(), 0);
  await page.evaluate((id) => localStorage.setItem(`${id}.newsSeen`, '0'), ID); // as if a release came out since the last visit
  await page.reload();
  await page.locator('.news-card').waitFor();
  assert.equal(await page.locator('.foot .kit-dot').count(), 1, 'the footer marks the news');
  await page.locator('.foot .ver a[href="#/news"]').click(); // the footer leads to What's new
  await page.locator('.news li').first().waitFor();
  assert.equal(await page.locator('.news li').count(), news.length, 'every entry is listed');
  assert.match(await page.locator('.news').innerText(), /Novedades/, 'in the player\'s language');
  assert.equal(await page.locator('.foot .kit-dot').count(), 0, 'seen news lose the dot');
  await page.locator('.langs [data-lang=en]').click();
  assert.match(await page.locator('.news').innerText(), /What's new/, 'the page follows the language');
  await page.locator('.news-more a').click(); // and from there to the technical changelog
  await page.locator('#clog h3').first().waitFor();
  assert.match(await page.locator('#clog h3').first().innerText(), new RegExp(VERSION.replace(/\./g, '\\.')), 'the newest release on top');
  await page.locator('.back').click();
  await page.locator('.news li').first().waitFor();
  await page.locator('.back').click();
  await page.locator('.hero').waitFor();
  assert.equal(await page.locator('.news-card').count(), 0, 'seen news leave the hub');
  await page.evaluate((id) => localStorage.setItem(`${id}.version`, '0.0.1'), ID); // as if the last open ran an older version
  await page.reload();
  await page.locator('.hero').waitFor();
  assert.match(await page.locator('.hero .bubble').innerText(), new RegExp(`${VERSION.replace(/\./g, '\\.')}`), 'after an update El Titán says which version runs');
  await page.reload();
  await page.locator('.hero').waitFor();
  assert.doesNotMatch(await page.locator('.hero .bubble').innerText(), new RegExp(VERSION.replace(/\./g, '\\.')), 'only once');
  assert.ok(await page.locator('#installHelp').isHidden());
  await page.locator('#installBtn').click(); // no install prompt in a test browser: the help shows instead
  assert.ok(await page.locator('#installHelp').isVisible(), 'the install help shows when the browser cannot prompt');
});

// ---------- the kit's extras: costumes, backup, secrets ----------
const SEASONS = ['birthday', 'newyear', 'santjordi', 'halloween', 'christmas']; // the costumes that rise above his head (summer: sunglasses)
const HAT_SIZES = [[360, 640], [640, 360], [390, 844]];
await test('costume: ?season= dresses El Titán inside his face group, on the hub, a redraw and the player; ?season=none leaves him bare', {}, async (page) => {
  await hub(page, `${URL_}?season=christmas`);
  await page.locator('#heroMascot svg[data-kit-costume="christmas"] .titan-face > .kit-costume-christmas').waitFor({ state: 'attached' });
  await page.waitForFunction(() => !document.body.classList.contains('fx-first')); // the hub's entrance (fx.js) is over
  await page.evaluate(() => { document.querySelector('.hero .bubble').textContent = 'Hola'; }); // the shortest bubble: the mascot sets the height
  for (const [w, h] of HAT_SIZES) {
    await page.setViewportSize({ width: w, height: h });
    const [hat, top] = await page.evaluate(() => [document.querySelector('#heroMascot .kit-costume').getBoundingClientRect().top, document.querySelector('.top').getBoundingClientRect().bottom]);
    assert.ok(hat >= top, `the hat is not under the header at ${w}px (hat ${Math.round(hat)}, header ends ${Math.round(top)})`);
  }
  // Every costume that rises above him gets its room (kit/season.js measures it: --kit-hat-room-px), in every hub pose.
  for (const season of SEASONS) {
    for (const [w, h] of HAT_SIZES) { // a fresh page per size: three taps each, never the five of the secret
      await page.setViewportSize({ width: w, height: h });
      await hub(page, `${URL_}?season=${season}`);
      await page.locator(`#heroMascot .kit-costume-${season}`).waitFor({ state: 'attached' });
      await page.waitForFunction(() => !document.body.classList.contains('fx-first'));
      await page.evaluate(() => { document.querySelector('.hero .bubble').textContent = 'Hola'; });
      for (let i = 0; i < 4; i++) { // idle, then the poses a tap strikes (work, cheer, rest)
        await page.waitForTimeout(60); // the kit measures again after a redraw or a resize
        const [hat, top] = await page.evaluate(() => [Math.min(...[...document.querySelectorAll('#heroMascot .kit-costume')].map((e) => e.getBoundingClientRect().top)), document.querySelector('.top').getBoundingClientRect().bottom]);
        assert.ok(hat >= top - 0.5, `${season}: the costume is not under the header at ${w}px, pose ${i} (top ${Math.round(hat)}, header ends ${Math.round(top)})`);
        await page.evaluate(() => window.scrollTo(0, 0));
        if (i < 3) await page.locator('#heroMascot').click();
      }
    }
  }
  await hub(page, `${URL_}?season=christmas`);
  await page.locator('#heroMascot').click(); // fx.js draws him again in another pose: the hat comes back by itself
  await page.waitForTimeout(50);
  assert.equal(await page.locator('#heroMascot .kit-costume').count(), 1, 'one hat, also after a redraw');
  assert.match(await page.locator('#heroMascot svg').getAttribute('class'), /titan-(work|cheer|rest)/);
  await page.goto(`${URL_}?season=christmas#/play/${ROUTINE}`);
  await page.locator('#player .mascot svg .kit-costume-christmas').waitFor({ state: 'attached' });
  await hub(page, `${URL_}?season=summer`);
  await page.locator('#heroMascot .titan-face > .kit-costume-summer').waitFor({ state: 'attached' });
  await hub(page, `${URL_}?season=none`);
  await page.waitForTimeout(100);
  assert.equal(await page.locator('.kit-costume').count(), 0, 'no costume when forced off');
});
// The player (0.19.3): its stage scrolls inside itself, so a hat rising above El Titán was cut off at the stage's top edge.
// Every hat in every pose the player shows (idle on the start screen and the get-ready step, work, rest, champ at the end),
// at the smallest screen, sideways and a common phone: the whole hat inside the stage, over no button, bar or field.
// Reduced motion keeps him still (the room has a margin for his breathing; the kit does not count CSS animations).
async function hatOnStage(page, where) {
  const r = await page.evaluate(() => {
    const m = document.querySelector('#player .p-stage .mascot'), stage = m && m.closest('.p-stage');
    if (!m || !m.getBoundingClientRect().width) return { hidden: true }; // compact steps leave him out (style.css)
    const s = stage.getBoundingClientRect(), hats = [...m.querySelectorAll('.kit-costume')].map((e) => e.getBoundingClientRect()).filter((h) => h.height);
    const controls = [...document.querySelectorAll('#player button, #player input, #player .progress')].filter((c) => !m.contains(c)).map((c) => [c.dataset.act || c.className, c.getBoundingClientRect()]);
    return { kind: stage.className, scroll: stage.scrollTop, n: hats.length, hats: hats.map((h) => [h.top, h.bottom, h.left, h.right]), stage: [s.top, s.bottom, s.left, s.right],
      over: hats.flatMap((h) => controls.filter(([, c]) => c.width && h.left < c.right && h.right > c.left && h.top < c.bottom && h.bottom > c.top).map(([n]) => n)) };
  });
  if (r.hidden) return false;
  assert.ok(r.n > 0, `${where}: El Titán wears the costume (${r.kind})`);
  assert.equal(r.scroll, 0, `${where}: the stage starts at its top`);
  for (const [top, , left, right] of r.hats) {
    assert.ok(top >= r.stage[0] - 0.5, `${where}: the hat is cut off at the top of the stage (${r.kind}: hat from ${Math.round(top)}, stage from ${Math.round(r.stage[0])})`);
    assert.ok(left >= r.stage[2] - 0.5 && right <= r.stage[3] + 0.5, `${where}: the hat leaves the stage sideways (${r.kind})`);
  }
  assert.deepEqual(r.over, [], `${where}: the hat covers a control (${r.kind})`);
  return true;
}
for (const [width, height] of HAT_SIZES) {
  await test('costume: every hat in every player pose, whole and over no control (start, get ready, work, rest, end)', { width, height, motion: 'reduce' }, async (page) => {
    for (const season of SEASONS) {
      await page.goto(`${URL_}?season=${season}#/play/micro-dosis`); // R8, short: get ready, work, rest, the end
      await page.locator(`#player .mascot svg[data-kit-costume="${season}"]`).waitFor({ state: 'attached' });
      await page.waitForTimeout(60); // the kit measures again after the first layout
      assert.ok(await hatOnStage(page, `${season} start`), `${season}: El Titán is on the start screen`);
      await page.locator('#player [data-act=start]').click();
      const poses = new Set();
      for (let i = 0; i < 20; i++) {
        await page.waitForTimeout(80);
        if (await hatOnStage(page, `${season} step ${i}`)) poses.add(await page.locator('#player .p-stage .mascot svg').getAttribute('class'));
        const skip = page.locator('#player [data-act=skip]');
        if (!(await skip.count())) break;
        await skip.click();
      }
      for (const p of ['work', 'rest', 'champ']) assert.ok([...poses].some((c) => c.includes(`titan-${p}`)), `${season}: checked the ${p} pose (${[...poses].join(', ')})`);
    }
  });
}
// The intro: El Titán drops into the ring wearing the hat; the hat stays on the screen.
for (const [width, height] of HAT_SIZES) {
  await test('costume: the hat stays on the screen in the intro', { width, height }, async (page) => {
    for (const season of SEASONS) {
      await page.goto(`${URL_}?intro&season=${season}`);
      await page.locator(`.intro-titan .kit-costume-${season}`).waitFor({ state: 'attached' });
      await page.waitForTimeout(700); // the drop is over (0.55 s)
      const [top, bottom] = await page.locator(`.intro-titan .kit-costume-${season}`).evaluate((e) => { const r = e.getBoundingClientRect(); return [r.top, r.bottom]; });
      assert.ok(top >= 0 && bottom <= height, `${season}: the hat is on the screen in the intro (${Math.round(top)} to ${Math.round(bottom)})`);
      await page.evaluate((id) => sessionStorage.removeItem(`${id}.intro`), ID);
    }
  });
}

// A phone with real use: history with weights and results, level marks, notes, a workout in progress, settings. The values
// are the raw strings app.js and player.js write (the language as 0.17.0 saved it: a plain string).
function phoneData() {
  const at = (d) => new Date(Date.now() - d * 864e5).toISOString();
  const log = Array.from({ length: 9 }, (_, i) => ({ at: at(i * 2 + 1), routine: ROUTINE, done: i !== 4, steps: i === 4 ? 7 : 18, total: 18,
    weights: { dumbbells: i < 4 ? 12 : 10 }, results: { [EXERCISE]: { sets: [8, 8 - (i % 2), 7], max: 10 } } }));
  return {
    log: JSON.stringify(log),
    feel: JSON.stringify([{ at: at(1), routine: ROUTINE, ex: EXERCISE, v: 'easy' }, { at: at(3), routine: ROUTINE, ex: EXERCISE, v: 'easy' }]),
    notes: JSON.stringify([{ at: at(1), routine: ROUTINE, kind: 'work', ex: EXERCISE, seconds: 40, round: 1, rounds: 2, tag: 'hard', text: 'hombro «derecho» & codo' }]),
    session: JSON.stringify({ routine: ROUTINE, sig: 'x', idx: 3, at: Date.now() - 600e3, set: 2, sets: 6, steps: 2, total: 6, weights: { dumbbells: 12 }, results: {} }),
    lang: 'en', muted: '1', open: '["r:more","e:floor"]', newsSeen: '5',
  };
}
const ours = (page) => page.evaluate((id) => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith(`${id}.`)).sort().map((k) => [k, localStorage.getItem(k)])), ID);
for (const [width, height, text] of [[360, 640, 100], [360, 640, 130], [640, 360, 100], [390, 844, 160]]) for (const dark of [false, true]) {
  await test('the More sheet (Your data) fits', { width, height, dark, text }, async (page) => {
    await hub(page);
    await page.locator('.kit-more-btn').click();
    await page.locator('.kit-bk-export').waitFor();
    await fits(page, ['.kit-sheet', '.kit-sheet-head h2', '.kit-bk-hint', '.kit-bk-export', '.kit-bk-import'], 'More sheet');
  });
}
await test('backup: export, wipe, import: history, weights, marks, notes and the workout in progress are back, byte for byte', {}, async (page) => {
  await hub(page);
  await page.evaluate(([id, d]) => { for (const [k, v] of Object.entries(d)) localStorage.setItem(`${id}.${k}`, v); }, [ID, phoneData()]);
  await page.reload();
  await page.locator('.history li').first().waitFor();
  const before = await ours(page);
  await page.locator('.kit-more-btn').click();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('.kit-bk-export').click()]);
  assert.match(dl.suggestedFilename(), new RegExp(`^${ID}-\\d{4}-\\d{2}-\\d{2}\\.json$`));
  const file = JSON.parse(readFileSync(await dl.path(), 'utf8'));
  assert.equal(file.app, ID);
  assert.equal(file.version, VERSION);
  assert.equal(file.data.log.length, 9, 'the whole history');
  assert.equal(file.data.log[0].weights.dumbbells, 12, 'with its weights');
  assert.equal(file.data.lang, 'en', 'and the settings');
  assert.ok(!('version' in file.data) && !('backupAt' in file.data), 'neither the running version nor the kit\'s own note');
  assert.match(await page.locator('.kit-bk-last').innerText(), /Last copy/, 'the sheet says when');
  // A new phone: nothing saved, then something else written.
  await page.evaluate((id) => { for (const k of Object.keys(localStorage)) if (k.startsWith(`${id}.`)) localStorage.removeItem(k); localStorage.setItem(`${id}.junk`, '1'); }, ID);
  await page.goto(URL_);
  await page.reload();
  await page.locator('.hero').waitFor();
  assert.equal(await page.locator('.history li').count(), 0, 'the wiped phone has no history');
  await page.locator('.langs [data-lang=en]').click();
  await page.locator('.kit-more-btn').click();
  const input = page.locator('.kit-bk-import input');
  await input.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ ...file, app: 'padel-score' })) });
  await page.locator('.kit-bk-msg').waitFor();
  assert.match(await page.locator('.kit-bk-msg').innerText(), /another app \(padel-score\)/, 'another app\'s copy is refused');
  await input.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(readFileSync(await dl.path())) });
  await page.locator('.kit-bk-confirm').waitFor();
  const facts = await page.locator('.kit-bk-facts').innerText();
  for (const re of [/9 workouts in the history/, /Dumbbells: 12 kg/, /2 level marks/, /1 notes/, /A workout in progress/]) assert.match(facts, re, 'the copy says what it holds');
  const reloaded = page.waitForEvent('load');
  await page.locator('.kit-bk-yes').click();
  await reloaded;
  await page.locator('.history li').first().waitFor();
  const after = await ours(page);
  for (const k of Object.keys(before)) if (!/\.(version|backupAt)$/.test(k)) assert.equal(after[k], before[k], `${k} restored exactly`);
  assert.equal(after[`${ID}.junk`], undefined, 'what the copy did not have is gone');
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'en', 'the language came back');
  assert.equal(await page.locator('.history li').count(), 5, 'the hub shows the history again');
  assert.ok(await page.locator('.card.pending').count(), 'and the workout in progress');
});

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
await test('secrets: five quick taps make El Titán do something silly and say a secret line; every tap still strikes a pose; the Konami code starts the party', {}, async (page) => {
  await hub(page);
  await page.locator('.langs [data-lang=en]').click();
  await page.waitForFunction(() => !document.body.classList.contains('fx-first')); // the hub's entrance (fx.js) is over
  // Quick taps, as a thumb does them (a locator click waits for the wiggling mascot to stand still: too slow for 5 in 2 s).
  const box = await page.locator('#heroMascot').boundingBox();
  const tap = () => page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  for (let i = 0; i < 4; i++) { await tap(); await page.waitForTimeout(120); }
  assert.match(await page.locator('#heroMascot svg').getAttribute('class'), /titan-(work|cheer|rest)/, 'a tap still strikes a pose');
  assert.ok(!lines.secret.en.includes(await page.locator('.hero .bubble').innerText()), 'four taps are not the secret');
  await tap();
  await page.waitForFunction((pool) => pool.includes(document.querySelector('.hero .bubble').textContent), lines.secret.en, { timeout: 2000 });
  assert.ok(await page.evaluate(() => !!document.querySelector('#heroMascot.kit-spin, #heroMascot.kit-jump')), 'a silly move');
  const anim = await page.locator('#heroMascot').evaluate((e) => `${e.className} → ${getComputedStyle(e).animationName}`);
  assert.match(anim, /→ kit-(spin|jump)/, `the move wins over the wiggle (${anim})`);
  for (const k of KONAMI) await page.keyboard.press(k);
  await page.locator('.kit-party img').first().waitFor({ state: 'attached' });
  assert.ok(await page.locator('.kit-party img').count() > 10, 'it rains Titáns');
  assert.equal(await page.locator('.kit-party').evaluate((e) => getComputedStyle(e).pointerEvents), 'none', 'the party never takes a tap');
  await page.locator('.card.routine').first().click(); // the app works under it
  await page.locator('#player [data-act=start]').waitFor();
});
await test('secrets: a long press on the version starts the party; never while the player is open', {}, async (page) => {
  await page.goto(`${URL_}#/play/${ROUTINE}`);
  await page.locator('#player [data-act=start]').waitFor();
  for (const k of KONAMI) await page.keyboard.press(k);
  await page.waitForTimeout(300);
  assert.equal(await page.locator('.kit-party').count(), 0, 'no party on the start screen');
  await page.locator('#player [data-act=start]').click();
  await page.locator('#player [data-act=pause]').waitFor();
  for (const k of KONAMI) await page.keyboard.press(k);
  assert.equal(await page.evaluate(() => Kit.secrets.party()), false, 'nor in a workout');
  await page.locator('#player [data-act=exit]').click();
  await page.locator('.hero').waitFor();
  await page.locator('.kit-ver-name').scrollIntoViewIfNeeded();
  const v = await page.locator('.kit-ver-name').boundingBox();
  await page.mouse.move(v.x + 5, v.y + 5); await page.mouse.down(); await page.waitForTimeout(900); await page.mouse.up();
  await page.locator('.kit-party').waitFor({ state: 'attached' });
});
await test('secrets: with reduced motion nothing moves, the line is still said, the party is a still row', { motion: 'reduce' }, async (page) => {
  await hub(page);
  for (let i = 0; i < 5; i++) await page.locator('#heroMascot').click();
  await page.waitForFunction((pool) => pool.includes(document.querySelector('.hero .bubble').textContent), lines.secret.es, { timeout: 2000 });
  assert.equal(await page.locator('#heroMascot.kit-spin, #heroMascot.kit-jump, .kit-confetti').count(), 0);
  await page.evaluate(() => Kit.secrets.party());
  await page.locator('.kit-party-calm').waitFor();
});

// ---------- updates and offline (a real service worker) ----------
// A new release comes out (the server serves a newer sw.js) while a workout is running, then paused: no reload. Leaving
// the player reloads the page once, onto the new version. The first install never reloads.
const newWorker = (page) => page.waitForFunction((v) => navigator.serviceWorker.controller && caches.keys().then((k) => k.includes(v)), `${ID}-${VERSION}-next`, { timeout: 8000, polling: 200 });
await test('updates: no reload on first install, none during a workout (running or paused), one after it; offline', { sw: true }, async (page, ctx) => {
  bumped = false;
  await hub(page);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 8000 });
  await page.evaluate(() => { window.__same = 1; });
  await page.waitForTimeout(400);
  assert.equal(await page.evaluate(() => window.__same), 1, 'the first install does not reload the page');
  assert.deepEqual(await page.evaluate(async () => (await caches.keys()).filter((k) => !k.endsWith('-speech'))), [`${ID}-${VERSION}`], 'the cache is named after the version');
  await page.locator('.card.routine').first().click();
  await page.locator('#player [data-act=start]').click();
  await page.locator('#player [data-act=pause]').waitFor();
  bumped = true; // a new release is out, and the app comes back to the screen mid-set
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await newWorker(page);
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => window.__same), 1, 'no reload while a workout runs');
  await page.locator('#player [data-act=pause]').click();
  assert.ok(await page.locator('.player.is-paused, #player.is-paused').count(), 'paused');
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.waitForTimeout(800);
  assert.equal(await page.evaluate(() => window.__same), 1, 'no reload while a workout is paused');
  assert.ok(await page.locator('body.playing').count(), 'still in the workout');
  const reloaded = page.waitForEvent('load', { timeout: 5000 });
  await page.locator('#player [data-act=exit]').click(); // the "leave the workout?" confirm is accepted
  await reloaded;
  await page.locator('.hero').waitFor();
  assert.equal(await page.evaluate(() => window.__same), undefined, 'reloaded once the workout was left');
  assert.deepEqual(await page.evaluate(async () => (await caches.keys()).filter((k) => !k.endsWith('-speech'))), [`${ID}-${VERSION}-next`], 'the old cache is gone');
  await page.evaluate(() => { window.__same = 2; });
  await page.waitForTimeout(600);
  assert.equal(await page.evaluate(() => window.__same), 2, 'only one reload');
  bumped = false;
  await ctx.setOffline(true);
  await page.reload();
  await page.locator('.card.routine').first().waitFor();
  await page.goto(`${URL_}#/play/${ROUTINE}`);
  await page.locator('#player [data-act=start]').waitFor();
  await page.goto(`${URL_}#/news`);
  await page.locator('.news li').first().waitFor();
  await page.locator('.news-more a').click();
  await page.locator('#clog h3').first().waitFor(); // the changelog is in the offline cache too
  await ctx.setOffline(false);
});

// The hub and the exercise page are never busy: a new version there reloads at once.
await test('updates: on the hub a new version reloads at once', { sw: true }, async (page) => {
  bumped = false;
  await hub(page);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 8000 });
  await page.evaluate(() => { window.__same = 1; });
  bumped = true;
  const reloaded = page.waitForEvent('load', { timeout: 8000 });
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await reloaded;
  await page.locator('.hero').waitFor();
  assert.equal(await page.evaluate(() => window.__same), undefined, 'reloaded on the hub');
  bumped = false;
});

await browser.close();
await server.close();
console.log(`test-browser: ${passed} passed${failed ? `, ${failed} FAILED` : ''}`);
if (failed) process.exit(1);
