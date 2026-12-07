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
const SHELL = ['.top', '.brand', '#muteBtn', '.langs button', '.foot', '.foot .ver'];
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
// ---------- the workout sideways (0.20.4): two columns, the main action on the screen ----------
// Upright it is one column (El Titán, his line, the exercise); sideways (640×360, 844×390) El Titán, his line and the
// transport buttons take the left column and the exercise the right, so every step of a set counted in reps (target,
// weight, counter, Hecho) shows whole, with no scrolling. R4 has every kind of step: get ready with the weight, rest,
// reps, a range with the weight, to failure.
for (const [width, height] of [[640, 360], [844, 390], [360, 640], [390, 844]]) {
  await test('workout: every step\'s main action on the screen without scrolling; sideways in two columns', { width, height, motion: 'reduce' }, async (page) => {
    const wide = width > height;
    await hub(page);
    await page.goto(`${URL_}#/play/ct-fuerza`);
    await page.locator('#player [data-act=start]').click();
    const kinds = new Set();
    for (let i = 0; i < 80; i++) {
      await page.waitForTimeout(60);
      const st = await page.evaluate(() => {
        const stage = document.querySelector('#player .p-stage'), box = (s) => document.querySelector(`#player ${s}`)?.getBoundingClientRect().toJSON();
        const cut = [stage, ...stage.querySelectorAll('.p-side, .p-main')].filter((e) => getComputedStyle(e).display !== 'contents' && e.scrollHeight > e.clientHeight + 1).map((e) => e.className);
        return { kind: stage.className, reps: !!stage.querySelector('.reps-target'), cut, mascot: box('.mascot'), done: box('[data-act=done]'), pause: box('[data-act=pause]'), main: box('.p-main') };
      });
      if (st.kind.includes('kind-done')) break;
      kinds.add(st.reps ? 'reps' : st.kind.match(/kind-(\w+)/)[1]);
      const where = `${st.kind} (step ${i})`;
      if (wide || st.reps) assert.deepEqual(st.cut, [], `${where}: nothing to scroll to`);
      await onScreen(page, '#player [data-act=pause]', where);
      if (st.reps) await onScreen(page, '#player [data-act=done]', where);
      if (wide) {
        assert.ok(st.mascot?.width > 60, `${where}: El Titán is there sideways (${Math.round(st.mascot?.width)} px)`);
        assert.ok(st.mascot.right <= st.main.left && st.pause.right <= st.main.left, `${where}: El Titán and the buttons on the left, the exercise on the right`);
      } else assert.ok(!st.main?.width, `${where}: upright the stage is one column, as before`);
      const done = page.locator('#player [data-act=done]');
      if (await done.count()) await done.click(); else await page.locator('#player [data-act=skip]').click();
    }
    for (const k of ['prep', 'rest', 'reps']) assert.ok(kinds.has(k), `checked a ${k} step (${[...kinds].join(', ')})`);
  });
}

// ---------- the ⓘ exercise names (0.20.6): a tap area of about 44 px, and no tap area swallows a neighbour's ----------
// A name in a title is tappable at least 44 px tall across the title; a start-screen list row across the whole row, rows
// edge to edge. Every other button, field and El Titán still gets the taps at its own centre, on every step of R4.
async function tapAreas(page, where) {
  const bad = await page.evaluate(() => {
    const out = [], H = innerHeight, W = innerWidth;
    const at = (x, y) => document.elementFromPoint(x, y);
    const owns = (e, x, y) => { const h = at(x, y); return !!h && (h === e || e.contains(h)); };
    const seen = (r) => r.width && r.height && r.top >= 0 && r.bottom <= H && r.left >= 0 && r.right <= W;
    const clipped = (e, r) => { for (let p = e.parentElement; p; p = p.parentElement) { const c = p.getBoundingClientRect(), o = getComputedStyle(p).overflowY; if (o !== 'visible' && (r.top < c.top || r.bottom > c.bottom)) return true; } return false; };
    for (const e of document.querySelectorAll('#player .p-name')) {
      const r = e.getBoundingClientRect();
      if (!seen(r) || clipped(e, r)) continue;
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const name = `«${e.textContent.trim().slice(0, 24)}»`;
      if (e.closest('.p-title')) {
        let t = y, b = y; while (owns(e, x, t - 1) && t > 0) t--; while (owns(e, x, b + 1) && b < H) b++;
        if (b - t + 1 < 43) out.push(`${name} in the title is ${Math.round(b - t + 1)} px tall to a tap`);
      } else {
        const li = e.closest('li').getBoundingClientRect();
        for (const [px, py] of [[li.left + 2, li.top + 2], [li.right - 2, li.bottom - 2], [x, y]]) if (!owns(e, px, py)) out.push(`${name}: its row is not its own at ${Math.round(px)},${Math.round(py)}`);
      }
    }
    for (const e of document.querySelectorAll('#player button:not(.p-name), #player input, #player .mascot')) {
      const r = e.getBoundingClientRect();
      if (!seen(r) || clipped(e, r) || getComputedStyle(e).visibility === 'hidden') continue;
      if (!owns(e, r.left + r.width / 2, r.top + r.height / 2)) out.push(`${e.dataset.act || e.className || e.tagName} lost its own centre to ${at(r.left + r.width / 2, r.top + r.height / 2)?.className}`);
    }
    return out;
  });
  assert.deepEqual(bad, [], where);
}
for (const [width, height, text] of [[360, 640, 100], [640, 360, 100], [360, 640, 130]]) {
  await test('ⓘ names: a tap area of about 44 px in a title, the whole row in the list, and every neighbour keeps its taps', { width, height, motion: 'reduce', text }, async (page) => {
    await hub(page);
    await page.goto(`${URL_}#/play/codigo-titan`);
    await page.locator('#player .p-list .p-name').first().waitFor();
    await tapAreas(page, 'start screen');
    await page.goto(`${URL_}#/play/ct-fuerza`);
    await page.locator('#player [data-act=start]').click();
    let titles = 0;
    for (let i = 0; i < 80; i++) {
      await page.waitForTimeout(60);
      if (await page.locator('#player .kind-done').count()) break;
      titles += await page.locator('#player .p-title .p-name').count();
      await tapAreas(page, `step ${i}`);
      const done = page.locator('#player [data-act=done]');
      if (await done.count()) await done.click(); else await page.locator('#player [data-act=skip]').click();
    }
    assert.ok(titles > 5, `checked the names in the titles (${titles})`);
  });
}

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
    // Sideways the stage has no box (style.css): El Titán's half of it (.p-side) is the box that scrolls.
    const m = document.querySelector('#player .p-stage .mascot'), side = m && m.closest('.p-side');
    const stage = side && getComputedStyle(side).display !== 'contents' ? side : m && m.closest('.p-stage');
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
// Every hat sits on El Titán's head and shows, in every pose (0.20.4: holding the belt over his head in the champion pose,
// the end screen and the share card, the hat sat on top of the belt and behind it). Drawn big from app.json's costume.
await test('costume: in every pose each hat is on his head and in sight, never hidden behind or sitting on the belt', {}, async (page) => {
  await hub(page, `${URL_}?season=none`);
  const bad = await page.evaluate(async (seasons) => {
    const costume = (await (await fetch('app.json')).json()).costume, out = [];
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:40px;top:160px;width:300px;z-index:99;background:#fff';
    document.body.append(box);
    for (const pose of Titan.poses) for (const season of seasons) {
      box.innerHTML = Titan.svg(pose);
      const svg = box.querySelector('svg');
      for (const p of Kit.season.place(season, costume, pose).parts) (svg.querySelector(p.into) || svg).insertAdjacentHTML('beforeend', p.svg);
      const hat = svg.querySelector('.kit-costume').getBoundingClientRect(), face = svg.querySelector('.titan-face').getBoundingClientRect();
      const x = hat.left + hat.width / 2, y = hat.top + hat.height * 0.6, hit = document.elementFromPoint(x, y);
      if (!hit?.closest('.kit-costume')) out.push(`${season} ${pose}: the hat is hidden at its middle (by ${hit?.tagName})`);
      if (hat.bottom < face.top + face.height * 0.08 || x < face.left || x > face.right) out.push(`${season} ${pose}: the hat is not on his head`);
    }
    box.remove();
    return out;
  }, SEASONS);
  assert.deepEqual(bad, []);
});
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
// ---------- kit 1.3: El Titán's jingle and the win (kit/sound.js) ----------
// The probe counts oscillators (every kit sound and every timing beep makes some) and records vibrations; the kit's plays are
// recorded too, with the fake clock's time, next to every line El Titán is given to say (Kit.speech.say, stubbed: silent).
const audioProbe = () => {
  window.__osc = 0; window.__vib = []; window.__plays = []; window.__said = [];
  const A = window.AudioContext;
  if (A) { const make = A.prototype.createOscillator; A.prototype.createOscillator = function () { window.__osc++; return make.call(this); }; }
  Object.defineProperty(Navigator.prototype, 'vibrate', { configurable: true, value(p) { window.__vib.push(p); return true; } });
  addEventListener('DOMContentLoaded', () => {
    const k = window.Kit;
    const play = k.sound.play;
    k.sound.play = (name, o) => { const ms = play(name, o); window.__plays.push({ name, ms, at: Date.now() }); return ms; };
    if (k.speech) k.speech.say = async (text, o) => { window.__said.push({ text, at: Date.now() }); o?.onEnd?.(); };
  });
};
const probe = (page) => page.evaluate(() => ({ osc: window.__osc, vib: window.__vib.length, last: window.__vib[window.__vib.length - 1] || null }));
const unmute = (page) => page.addInitScript((id) => localStorage.setItem(`${id}.muted`, '0'), ID);
// Plays a short routine to its end with a fake clock: Start, then ten minutes later every timed set has run out (and counts).
async function finishWorkout(page, routine = 'micro-dosis') {
  await page.goto(`${URL_}#/play/${routine}`);
  await page.locator('#player [data-act=start]').click();
  await page.clock.runFor(1000);
  await page.clock.fastForward(10 * 60 * 1000);
  await page.clock.runFor(1000);
  await page.locator('#player .kind-done').waitFor();
}
await test('sound: nothing before the first tap; a tap on El Titán plays his jingle and vibrates with a pattern; ordinary taps stay silent', {}, async (page) => {
  await unmute(page);
  await page.addInitScript(audioProbe);
  await hub(page);
  assert.equal(await page.evaluate(() => Kit.sound.play('success')), 0, 'no sound before a gesture');
  assert.deepEqual(await probe(page), { osc: 0, vib: 0, last: null });
  await page.locator('#heroMascot').click();
  await page.waitForFunction(() => window.__osc > 0, null, { timeout: 2000 });
  const after = await probe(page);
  assert.ok(after.osc >= 5, `the jingle scheduled its notes (${after.osc} oscillators)`);
  assert.ok(Array.isArray(after.last) && after.last.length >= 3 && after.last.every((x) => x > 0), `vibrated with a pattern (${JSON.stringify(after.last)})`);
  assert.ok(await page.evaluate(() => Kit.sound.unlocked && Kit.sound.context.state === 'running'), 'the tap started the AudioContext');
  assert.deepEqual(await page.evaluate(() => window.__plays.filter((p) => p.ms > 0).map((p) => p.name)), ['jingle']);
  await page.waitForTimeout(2200); // the jingle is over
  const before = await probe(page);
  await page.locator('.langs [data-lang=en]').click();
  await page.locator('.card.routine').first().click();
  await page.locator('#player [data-act=start]').waitFor();
  await page.locator('#player [data-act=exit]').click();
  await page.locator('.hero').waitFor();
  assert.deepEqual(await probe(page), before, 'a language, a routine, leaving it: no sound, no vibration');
});
await test('sound: the player\'s mute silences El Titán\'s jingle and its vibration too; no Web Audio is a silent no-op', {}, async (page) => {
  await page.addInitScript(audioProbe); // the tests start muted (gym-coach.muted = 1, the player's 🔊/🔇)
  await hub(page);
  await page.locator('#heroMascot').click();
  await page.waitForTimeout(300);
  assert.deepEqual(await probe(page), { osc: 0, vib: 0, last: null }, 'muted: no sound, no vibration');
  assert.equal(await page.evaluate(() => Kit.sound.play('win')), 0);
  await page.evaluate(() => { delete window.AudioContext; delete window.webkitAudioContext; localStorage.setItem('gym-coach.muted', '0'); });
  assert.equal(await page.evaluate(() => typeof Kit.sound.play('jingle')), 'number', 'never throws');
});
// ---------- the mute in the hub's top bar: the same gym-coach.muted as the player's 🔊/🔇 ----------
const hubMute = (page) => page.evaluate(() => { const b = document.querySelector('#muteBtn'); return { text: b.textContent, pressed: b.getAttribute('aria-pressed'), label: b.getAttribute('aria-label'), stored: localStorage.getItem('gym-coach.muted') }; });
await test('hub mute: muting on the hub silences El Titán\'s jingle and its vibration; unmuting restores them; the taps on it are silent', {}, async (page) => {
  await unmute(page);
  await page.addInitScript(audioProbe);
  await hub(page);
  assert.deepEqual(await hubMute(page), { text: '🔊', pressed: 'true', label: 'Sonido y voz', stored: '0' });
  await page.locator('#muteBtn').click();
  assert.deepEqual(await hubMute(page), { text: '🔇', pressed: 'false', label: 'Sonido y voz', stored: '1' });
  await page.locator('#heroMascot').click();
  await page.waitForTimeout(400);
  assert.deepEqual(await probe(page), { osc: 0, vib: 0, last: null }, 'muted on the hub: no jingle, no vibration');
  assert.deepEqual(await page.evaluate(() => window.__plays.filter((p) => p.ms > 0)), [], 'muted: the kit played nothing');
  await page.locator('#muteBtn').click();
  assert.deepEqual(await hubMute(page), { text: '🔊', pressed: 'true', label: 'Sonido y voz', stored: '0' });
  assert.deepEqual(await probe(page), { osc: 0, vib: 0, last: null }, 'the mute button itself makes no sound');
  await page.locator('#heroMascot').click();
  await page.waitForFunction(() => window.__osc > 0, null, { timeout: 2000 });
  assert.ok((await probe(page)).osc >= 5, 'unmuted on the hub: the jingle plays again');
  assert.ok((await probe(page)).vib >= 1, 'and vibrates');
  // Muting mid-jingle stops it.
  await page.evaluate(() => { window.__stops = 0; const st = Kit.sound.stop; Kit.sound.stop = () => { window.__stops++; return st(); }; });
  await page.locator('#muteBtn').click();
  assert.equal(await page.evaluate(() => window.__stops), 1, 'muting stops the sound that is playing');
  for (const [lang, label] of [['ca', 'So i veu'], ['en', 'Sound and voice'], ['es', 'Sonido y voz']]) {
    await page.locator(`.langs [data-lang=${lang}]`).click();
    assert.equal((await hubMute(page)).label, label, `labelled in ${lang}`);
  }
});
await test('hub mute: one setting with the player\'s 🔊/🔇, both ways, remembered between visits; the timing beeps still play', {}, async (page) => {
  await page.addInitScript(audioProbe); // no unmute(): it would run again on every reload; the tests start muted
  await page.clock.install();
  await hub(page);
  await page.locator('#muteBtn').click(); // sound on, on the hub
  assert.equal((await hubMute(page)).stored, '0');
  await page.locator('#muteBtn').click(); // muted on the hub
  await page.goto(`${URL_}#/play/micro-dosis`);
  await page.locator('#player [data-act=start]').waitFor();
  const playerMute = () => page.locator('#player [data-act=mute]').evaluate((b) => ({ text: b.textContent, pressed: b.getAttribute('aria-pressed'), label: b.getAttribute('aria-label') }));
  await page.locator('#player [data-act=start]').click();
  await page.clock.runFor(1000);
  assert.deepEqual(await playerMute(), { text: '🔇', pressed: 'false', label: 'Sonido y voz' }, 'the player shows the hub\'s mute');
  await page.clock.fastForward(60 * 1000); // into the first set's last seconds: the countdown beeps
  await page.clock.runFor(4000);
  assert.ok((await probe(page)).osc > 0, 'muted from the hub, the workout\'s timing beeps still play');
  assert.deepEqual(await page.evaluate(() => window.__said), [], 'and El Titán says nothing aloud');
  await page.locator('#player [data-act=mute]').click(); // unmuted in the player
  assert.equal(await page.evaluate(() => localStorage.getItem('gym-coach.muted')), '0');
  await page.locator('#player [data-act=exit]').click(); // the "leave the workout?" confirm is accepted
  await page.locator('.hero').waitFor();
  assert.deepEqual(await hubMute(page), { text: '🔊', pressed: 'true', label: 'Sonido y voz', stored: '0' }, 'the hub shows the player\'s change');
  await page.reload();
  await page.locator('.hero').waitFor();
  assert.equal((await hubMute(page)).text, '🔊', 'remembered (sound on) on the next visit');
  await page.locator('#muteBtn').click();
  await page.reload();
  await page.locator('.hero').waitFor();
  assert.deepEqual(await hubMute(page), { text: '🔇', pressed: 'false', label: 'Sonido y voz', stored: '1' }, 'remembered (muted) on the next visit');
});
for (const [width, height, text] of [[360, 640, 100], [360, 640, 130], [360, 640, 160], [390, 844, 160], [640, 360, 100]]) {
  await test('hub mute: in the top bar, whole, beside the brand and the languages, in every language', { width, height, text }, async (page) => {
    await hub(page);
    for (const lang of ['ca', 'es', 'en']) {
      await page.locator(`.langs [data-lang=${lang}]`).click();
      await fits(page, ['.top', '.brand', '#muteBtn', '.langs button'], `top bar (${lang})`);
      const [brand, mute, langs, top] = await page.evaluate(() => ['.brand', '#muteBtn', '.langs', '.top'].map((s) => document.querySelector(s).getBoundingClientRect().toJSON()));
      assert.ok(brand.right <= mute.left && mute.right <= langs.left, `nothing overlaps (${Math.round(brand.right)} | ${Math.round(mute.left)}–${Math.round(mute.right)} | ${Math.round(langs.left)})`);
      assert.ok(mute.top >= top.top && mute.bottom <= top.bottom && mute.width >= 44 && mute.height >= 40, 'inside the bar, a big enough target');
    }
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const r = await page.locator('#muteBtn').boundingBox();
    assert.ok(r && r.y >= 0 && r.y + r.height <= height, 'still reachable at the bottom of the hub (the bar is sticky)');
  });
}
await test('sound: a finished workout ends on the win, after the line being said and before El Titán\'s end lines; never mid-workout', {}, async (page) => {
  await unmute(page);
  await page.addInitScript(audioProbe);
  await page.clock.install();
  await hub(page);
  await page.goto(`${URL_}#/play/micro-dosis`);
  await page.locator('#player [data-act=start]').click();
  await page.clock.runFor(5000);
  assert.deepEqual(await page.evaluate(() => window.__plays), [], 'no kit sound while the workout runs (the timing beeps are the player\'s own)');
  await page.evaluate(() => { window.__said = []; });
  await page.clock.fastForward(10 * 60 * 1000);
  await page.clock.runFor(1000);
  await page.locator('#player .kind-done').waitFor();
  await page.clock.runFor(5000);
  const { plays, said } = await page.evaluate(() => ({ plays: window.__plays, said: window.__said }));
  assert.equal(plays.length, 1, `one sound at the end (${JSON.stringify(plays)})`);
  assert.equal(plays[0].name, 'win');
  assert.ok(plays[0].ms > 1500, `the win sounds (${plays[0].ms} ms)`);
  const end = said.filter((s) => s.at >= plays[0].at);
  assert.ok(end.length >= 2, `his end lines are said (${JSON.stringify(said)})`);
  assert.ok(end[0].at >= plays[0].at + plays[0].ms, 'his lines wait for the win to end');
  assert.ok(lines.finish.es.includes(end[0].text) || lines.finish.es.some((l) => end[0].text.includes(l)), `the first is a finish line («${end[0].text}»)`);
  assert.ok(lines.motto.es.includes(end[1].text), `then a motto («${end[1].text}»)`);
  const words = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z]+/).filter((w) => w.length >= 6);
  assert.deepEqual(words(end[1].text).filter((w) => words(end[0].text).includes(w)), [], 'the motto never repeats the finish line (0.20.6)');
});
await test('sound: muted, a finished workout plays no win and says nothing', {}, async (page) => {
  await page.addInitScript(audioProbe);
  await page.clock.install();
  await hub(page);
  await finishWorkout(page);
  await page.clock.runFor(5000);
  assert.deepEqual(await page.evaluate(() => window.__plays.filter((p) => p.ms > 0)), []);
  assert.deepEqual(await page.evaluate(() => window.__said), []);
});

// ---------- kit 1.3: the share card of a finished workout (kit/share.js) ----------
// What a card looks like, read back from its PNG: size, colours, whether El Titán's box holds a drawing, every line inside.
const readCard = (page, opts) => page.evaluate(async (o) => {
  const c = await Kit.share.card({ mascot: (p) => Titan.svg(p), pose: 'champ', ...o });
  const head = new Uint8Array(await c.blob.slice(0, 8).arrayBuffer());
  const bmp = await createImageBitmap(c.blob);
  const cv = Object.assign(document.createElement('canvas'), { width: bmp.width, height: bmp.height });
  const g = cv.getContext('2d'); g.drawImage(bmp, 0, 0);
  const px = (x, y) => Array.from(g.getImageData(x, y, 1, 1).data.slice(0, 3)).join();
  const colours = new Set();
  for (let y = 5; y < bmp.height; y += 37) for (let x = 5; x < bmp.width; x += 37) colours.add(px(x, y));
  let inked = 0, total = 0;
  const m = c.layout.mascot;
  if (m) { const bg = px(3, Math.round(m.y + m.h / 2)); for (let y = m.y; y < m.y + m.h; y += 9) for (let x = m.x; x < m.x + m.w; x += 9) { total++; if (px(x, y) !== bg) inked++; } }
  const gm = c.canvas.getContext('2d'), out = [];
  for (const b of c.layout.blocks) for (const l of b.lines) {
    gm.font = `${b.weight} ${b.size.toFixed(1)}px ${getComputedStyle(document.body).fontFamily}`;
    const w = gm.measureText(l.text).width;
    if (w > c.layout.inner + 1 || l.y + b.size / 2 > c.layout.band.y) out.push(`${b.kind} «${l.text}» ${Math.round(w)} > ${c.layout.inner}`);
  }
  return { png: Array.from(head).join() === '137,80,78,71,13,10,26,10', w: bmp.width, h: bmp.height, colours: colours.size,
    mascot: m ? inked / total : 0, cut: out, fits: c.layout.fits, text: c.text, name: c.name, lines: c.layout.blocks.flatMap((b) => b.lines.map((l) => l.text)) };
}, opts);
await test('share: the end screen offers the card of the workout: El Titán, the routine, the time, the sets and his line', {}, async (page) => {
  await page.addInitScript(() => { delete Navigator.prototype.share; delete Navigator.prototype.canShare; });
  await page.clock.install();
  await hub(page);
  await page.locator('.langs [data-lang=en]').click();
  await finishWorkout(page);
  await page.locator('#player .share-btn').click();
  await page.locator('.kit-sh-img').waitFor();
  assert.equal(await page.locator('.kit-sh-share').count(), 0, 'no Share button where the browser cannot share');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('.kit-sh-save').click()]);
  assert.equal(dl.suggestedFilename(), 'gym-coach-share.png');
  const buf = readFileSync(await dl.path());
  assert.deepEqual([buf.readUInt32BE(16), buf.readUInt32BE(20)], [1080, 1350], 'the downloaded PNG');
  const r = await readCard(page, { title: routines.find((x) => x.id === 'micro-dosis').name, value: '10:01', label: 'of training', lines: ['3 of 3 sets · 2 exercises'] });
  assert.ok(r.png && r.colours >= 6, `a PNG, not blank (${r.colours} colours)`);
  assert.ok(r.mascot > 0.15, `El Titán is drawn (${Math.round(r.mascot * 100)} % of his box)`);
  assert.deepEqual(r.cut, []);
  assert.match(r.text, /^Quick hang \+ grip: 10:01 of training\n3 of 3 sets · 2 exercises\nTrain with El Titán too on Gym Coach: https:\/\/grojasv\.github\.io\/gym-coach\/$/);
});
await test('share: the card says what was done, in the player\'s language (sets, exercises, time, his end line)', {}, async (page) => {
  await page.addInitScript(() => {
    window.__copied = [];
    delete Navigator.prototype.share; delete Navigator.prototype.canShare;
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (s) => { window.__copied.push(s); } } });
  });
  await page.clock.install();
  await hub(page);
  await page.locator('.langs [data-lang=ca]').click();
  await finishWorkout(page);
  await page.clock.runFor(3000); // his end line (muted: shown, not said)
  await page.locator('#player .share-btn').click();
  await page.locator('.kit-sh-save:not([disabled])').click();
  await page.waitForFunction(() => window.__copied.length === 1, null, { timeout: 3000 });
  const text = await page.evaluate(() => window.__copied[0]);
  const [head, done, said, foot] = text.split('\n');
  assert.match(head, /^Penjada \+ agafada exprés: 10:\d\d d’entrenament$/, head);
  assert.equal(done, '3 de 3 sèries · 2 exercicis');
  assert.ok(lines.finish.ca.some((l) => said === `«${l}» — El Titán`), `his end line: ${said}`);
  assert.equal(foot, 'Entrena tu també amb el Titan a Gym Coach: https://grojasv.github.io/gym-coach/');
});
for (const dark of [false, true]) await test('share: the longest card still fits (wraps and shrinks, never cut), light and dark, in a costume', { dark }, async (page) => {
  await hub(page, `${URL_}?season=christmas`);
  const name = routines.map((x) => x.name.ca).sort((a, b) => b.length - a.length)[0];
  const line = `«${lines.finish.ca.slice().sort((a, b) => b.length - a.length)[0]}» — El Titán`;
  const spec = { title: name, value: '1:25:47', label: 'd’entrenament', lines: ['118 de 120 sèries · 14 exercicis', line] };
  const r = await readCard(page, spec);
  assert.ok(r.fits, 'it fits');
  assert.deepEqual(r.cut, []);
  assert.equal(r.lines.join('').replace(/\s+/g, ''), [spec.title, spec.value, spec.label, ...spec.lines].join('').replace(/\s+/g, ''), 'every word is on the card');
  assert.ok(r.mascot > 0.1, 'El Titán is still there');
});
await test('share: where the phone can share files, Share sends the PNG through navigator.share; a workout with no set done offers no card', {}, async (page) => {
  await page.addInitScript(() => {
    window.__shared = [];
    Object.defineProperty(Navigator.prototype, 'canShare', { configurable: true, value: (d) => !!(d && d.files && d.files.length) });
    Object.defineProperty(Navigator.prototype, 'share', { configurable: true, value: async (d) => { window.__shared.push({ files: (d.files || []).map((f) => [f.name, f.type, f.size]), text: d.text }); } });
  });
  await page.clock.install();
  await hub(page);
  await finishWorkout(page);
  await page.locator('#player .share-btn').click();
  await page.locator('.kit-sh-share:not([disabled])').click();
  await page.waitForFunction(() => window.__shared.length === 1, null, { timeout: 3000 });
  const [s] = await page.evaluate(() => window.__shared);
  assert.deepEqual(s.files.map((f) => f.slice(0, 2)), [['gym-coach-share.png', 'image/png']]);
  assert.ok(s.files[0][2] > 20000, 'a real image');
  await page.locator('dialog.kit-sheet').waitFor({ state: 'detached' });
  await page.locator('#player .p-controls [data-act=exit]').click();
  await page.locator('.hero').waitFor();
  await page.goto(`${URL_}#/play/micro-dosis`); // every set skipped: nothing to tell
  await page.locator('#player [data-act=start]').click();
  for (let i = 0; i < 20 && await page.locator('#player [data-act=skip]').count(); i++) await page.locator('#player [data-act=skip]').click();
  await page.locator('#player .kind-done').waitFor();
  assert.equal(await page.locator('#player .share-btn').count(), 0);
});
for (const [width, height, text] of [[360, 640, 100], [360, 640, 130], [390, 844, 160], [640, 360, 100]]) for (const dark of [false, true]) {
  await test('share: the end screen\'s button and the share sheet fit', { width, height, dark, text }, async (page) => {
    await page.clock.install();
    await hub(page);
    await finishWorkout(page);
    await page.clock.runFor(1000);
    // The fake clock holds the stamped title's entrance (fx.js) at its start, many times its size: play it to the end.
    await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.finish(); } catch { /* an endless one */ } }));
    await fits(page, ['.p-top', '.p-stage', '.p-title', '.p-meta', '.share-btn', '.p-controls .btn'], 'end screen');
    await page.locator('#player .share-btn').click();
    await page.locator('.kit-sh-img').waitFor();
    await page.locator('.kit-sh-img').evaluate((img) => img.decode());
    await fits(page, ['.kit-sheet', '.kit-sh-hint', '.kit-sh-img', '.kit-sh-save'], 'share sheet');
  });
}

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

// ---------- the language switch (kit 1.5): the kit builds it, CA · ES · EN; gym-coach keeps its separate square buttons ----------
const LANG_HITS = () => [...document.querySelectorAll('.langs [data-lang]')].map((b) => {
  const r = b.getBoundingClientRect(), a = getComputedStyle(b, '::after'), bw = getComputedStyle(b);
  const px = (v) => parseFloat(v) || 0;
  const pad = { l: r.left + px(bw.borderLeftWidth), t: r.top + px(bw.borderTopWidth), r: r.right - px(bw.borderRightWidth), b: r.bottom - px(bw.borderBottomWidth) };
  const hit = a.position === 'absolute' ? { l: pad.l + px(a.left), t: pad.t + px(a.top), r: pad.r - px(a.right), b: pad.b - px(a.bottom) } : { l: r.left, t: r.top, r: r.right, b: r.bottom };
  const x = { l: Math.min(hit.l, r.left), t: Math.min(hit.t, r.top), r: Math.max(hit.r, r.right), b: Math.max(hit.b, r.bottom) };
  const n = (v) => Math.round(v * 100) / 100;
  return { lang: b.dataset.lang, w: n(x.r - x.l), h: n(x.b - x.t), ...x };
});
for (const [width, height, text, dark] of [[360, 640, 100, false], [360, 640, 130, true], [390, 844, 100, true]]) {
  await test('language switch (kit 1.5): CA · ES · EN, separate gold-marked buttons, 44 × 44 to tap with no overlap, the top bar fits', { width, height, text, dark }, async (page) => {
    await hub(page);
    for (const lang of ['es', 'en']) {
      if (lang !== 'es') await page.locator(`.langs [data-lang=${lang}]`).click();
      const s = await page.evaluate(() => {
        const g = document.querySelector('.langs'), bs = [...g.querySelectorAll('button')];
        return { order: bs.map((b) => b.dataset.lang), pressed: bs.map((b) => b.getAttribute('aria-pressed')), labels: bs.map((b) => b.getAttribute('aria-label')),
          group: [g.getAttribute('role'), g.classList.contains('kit-langs-joined')], radius: getComputedStyle(bs[0]).borderTopLeftRadius,
          on: getComputedStyle(g.querySelector('[aria-pressed="true"]')).backgroundColor, gold: getComputedStyle(document.documentElement).getPropertyValue('--gold').trim() };
      });
      const where = `${lang} at ${width}px`;
      assert.deepEqual(s.order, ['ca', 'es', 'en'], where);
      assert.deepEqual(s.labels, ['Català', 'Español', 'English'], where);
      assert.deepEqual(s.pressed, ['ca', 'es', 'en'].map((l) => String(l === lang)), where);
      assert.deepEqual(s.group, ['group', false], `${where}: a group of separate buttons`);
      assert.equal(s.radius, '10px', `${where}: square-ish buttons, as before`);
      assert.equal(s.on, 'rgb(255, 199, 44)', `${where}: the current language is gold`);
      const hits = await page.evaluate(LANG_HITS);
      for (const h of hits) assert.ok(h.w >= 43.99 && h.h >= 43.99, `${where}: ${h.lang} takes a tap of ${h.w}×${h.h}`);
      for (let i = 1; i < hits.length; i++) assert.ok(hits[i].l >= hits[i - 1].r - 0.5, `${where}: the taps of ${hits[i - 1].lang} and ${hits[i].lang} overlap`);
      const bar = await page.evaluate(() => {
        const W = innerWidth, els = ['.brand', '#muteBtn', '.langs'].map((q) => document.querySelector(q).getBoundingClientRect());
        const cross = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
        return { out: els.some((r) => r.left < -0.5 || r.right > W + 0.5), overlap: cross(els[1], els[2]) || cross(els[0], els[1]), page: document.documentElement.scrollWidth - W };
      });
      assert.deepEqual(bar, { out: false, overlap: false, page: 0 }, `${where}: the top bar fits`);
    }
  });
}
// The first open (kit 1.5): the phone's languages in order; the first that is CA, ES or EN wins; none: English.
for (const [phone, want, word] of [[['fr-FR'], 'en', /Routines/], [['fr', 'es-MX'], 'es', /Rutinas/], [['de-DE', 'ca-ES', 'es-ES'], 'ca', /Rutines/], [['en-GB', 'ca'], 'en', /Routines/]]) {
  await test(`languages (kit 1.5): a first open on a phone set to ${phone.join(', ')} shows ${want.toUpperCase()}`, { width: 360, height: 640 }, async (page) => {
    await page.addInitScript((l) => { Object.defineProperty(Navigator.prototype, 'languages', { get: () => l }); Object.defineProperty(Navigator.prototype, 'language', { get: () => l[0] }); }, phone);
    await hub(page);
    assert.equal(await page.evaluate(() => document.documentElement.lang), want);
    assert.match(await page.locator('#view').innerText(), word);
    assert.equal(await page.locator(`.langs [data-lang=${want}]`).getAttribute('aria-pressed'), 'true');
  });
}

// ---------- the speech bubble (kit 1.5): the kit's .kit-bubble, its tail on El Titán's mouth, one line or three, bare or in a hat ----------
const ONE = '¡Vamos!', THREE = '¡Bienvenido al ring, titán! Hoy toca construir ese chasis, serie a serie, sin prisa y sin pausa.';
for (const [width, height, season, dark] of [[360, 640, 'none', false], [390, 844, 'none', true], [360, 640, 'christmas', true], [390, 844, 'christmas', false]]) {
  await test(`bubble (kit 1.5): the hub's tail points at El Titán's mouth (${season})`, { width, height, dark, motion: 'reduce' }, async (page) => {
    await hub(page, `${URL_}?season=${season}`);
    assert.deepEqual(await page.evaluate(() => { const b = document.querySelector('.hero .bubble'); return [b.tagName, b.classList.contains('kit-bubble'), b.dataset.tail]; }), ['P', true, 'left']);
    const seen = [];
    for (const text of [ONE, THREE]) {
      await page.evaluate((t) => { document.querySelector('.hero .bubble').textContent = t; }, text);
      const m = await page.evaluate(() => {
        const b = document.querySelector('.hero .bubble'), r = b.getBoundingClientRect(), s = getComputedStyle(b, '::before'), a = getComputedStyle(b, '::after');
        const mo = document.querySelector('#heroMascot .titan-mouth').getBoundingClientRect(), sv = document.querySelector('#heroMascot svg').getBoundingClientRect();
        const range = document.createRange(); range.selectNodeContents(b);
        return { tail: r.top + parseFloat(s.top) + parseFloat(getComputedStyle(b).borderTopWidth), x: parseFloat(s.left) + parseFloat(getComputedStyle(b).borderLeftWidth),
          drawn: [s.content, a.content, s.clipPath.startsWith('polygon')], mouth: mo.top + mo.height / 2, gap: r.left - sv.right,
          lines: new Set([...range.getClientRects()].map((q) => Math.round(q.top))).size, scroll: document.documentElement.scrollWidth - innerWidth };
      });
      const where = `«${text.slice(0, 10)}» at ${width}px`;
      assert.deepEqual(m.drawn, ['""', '""', true], `${where}: the tail is the kit's two triangles`);
      assert.ok(Math.abs(m.x) < 0.75, `${where}: the tail sits on the bubble's left edge (${m.x})`);
      assert.ok(Math.abs(m.tail - m.mouth) <= 6, `${where}: the tail is at ${m.tail.toFixed(1)}, his mouth at ${m.mouth.toFixed(1)}`);
      assert.ok(m.gap >= 12, `${where}: room for the tail beside him (${m.gap.toFixed(1)}px)`);
      assert.equal(m.scroll, 0, `${where}: nothing sideways`);
      seen.push(m);
    }
    assert.equal(seen[0].lines, 1); assert.ok(seen[1].lines >= 3, `the long line takes three lines or more (${seen[1].lines})`);
    assert.ok(Math.abs(seen[0].tail - seen[1].tail) < 0.5, `the tail stays put from one line to three (${seen[0].tail} → ${seen[1].tail})`);
  });
}
await test('bubble (kit 1.5): a new line pops; the player\'s bubbles have no tail', { width: 360, height: 640 }, async (page) => {
  await hub(page);
  await page.waitForFunction(() => !document.body.classList.contains('fx-first'));
  await page.evaluate(() => Kit.ctx.say('¡Vamos!')); // what the backup messages and the secret lines go through
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.hero .bubble')).animationName), 'kit-bubble-pop', 'a new line pops');
  await page.goto(`${URL_}#/play/${ROUTINE}`);
  await page.locator('#player [data-act=start]').waitFor();
  const intro = await page.evaluate(() => { const b = document.querySelector('#player .bubble'); return [b.classList.contains('kit-bubble'), b.dataset.tail, getComputedStyle(b, '::before').content]; });
  assert.deepEqual(intro, [true, 'none', 'none'], 'the start screen\'s bubble: the kit\'s, no tail');
  await page.locator('#player [data-act=start]').click();
  await page.locator('#player [data-act=pause]').waitFor();
  const run = await page.evaluate(() => { const b = document.querySelector('#player .bubble'); return b && [b.classList.contains('kit-bubble'), b.dataset.tail, getComputedStyle(b, '::before').content]; });
  if (run) assert.deepEqual(run, [true, 'none', 'none'], 'a running step\'s bubble: the kit\'s, no tail');
});

await browser.close();
await server.close();
console.log(`test-browser: ${passed} passed${failed ? `, ${failed} FAILED` : ''}`);
if (failed) process.exit(1);
