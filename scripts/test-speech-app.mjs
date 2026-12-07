// El Titán's voice (kit/speech.js with this app's recordings): node scripts/test-speech-app.mjs
// 1. Coverage in Node: every Spanish and English text the player can say on any routine's timeline (speech/phrases.mjs spoken()) has a clip
//    for each of its sentences.
// 2. Real Chrome, with faked phone voices and silent clips (no noise): Start plays the cues as clips one after another, the
//    phone's voice stays quiet in Spanish and English, Catalan with no Catalan voice says the Spanish recordings, mute silences it.
// 3. Real Chrome, real files: the first cue's recorded clip plays to the end.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { serve, ROOT } from './serve.mjs';
import { spoken } from '../speech/phrases.mjs';

const Speech = createRequire(import.meta.url)(join(ROOT, 'kit/speech.js'));
const manifest = JSON.parse(readFileSync(join(ROOT, 'speech/manifest.json'), 'utf8'));
const routines = JSON.parse(readFileSync(join(ROOT, 'data/routines.json'), 'utf8'));
let passed = 0, failed = 0;
const fail = (name, e) => { failed++; console.error(`✗ ${name}\n  ${String(e.message).split('\n').slice(0, 8).join('\n  ')}`); };

// ---------- 1. coverage ----------
for (const [l, name] of [['es', 'Spanish'], ['en', 'English']]) {
  try {
    const clips = manifest.clips[l] || {};
    const texts = new Set(spoken(ROOT).flatMap((i) => i.says[l]));
    const missing = [...texts].filter((t) => !Speech.sentences(t).every((s) => clips[Speech.key(s)]));
    console.log(`speech coverage: ${texts.size - missing.length}/${texts.size} ${name} lines fully recorded`);
    assert.deepEqual(missing.slice(0, 5), [], `${name} lines with a sentence not recorded (npm run speech)`);
    passed++;
  } catch (e) { fail(`coverage ${l}`, e); }
}

// ---------- 2 and 3. the browser ----------
let chromium;
try { ({ chromium } = await import('playwright-core')); } catch { console.error('playwright-core is missing: run `npm install` first'); process.exit(1); }
const ROUTINE = routines[0].id;
function wav(seconds = 0.15) {
  const n = Math.round(8000 * seconds), b = Buffer.alloc(44 + n, 128);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40);
  return b;
}
const V = (name, lang) => ({ name, lang, voiceURI: name, localService: true, default: false });
const PHONE = [V('Mónica', 'es-ES'), V('Daniel', 'en-GB')]; // no Catalan voice, like most phones
const server = await serve();
const browser = await chromium.launch({ channel: 'chrome' });
async function open(ctx, { fake = true, lang = 'es', muted = false } = {}) {
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)\.com/.test(m.location()?.url || '')) page.errors.push(m.text()); });
  if (fake) await page.route('**/speech/*/*.m4a', (r) => r.fulfill({ body: wav(), contentType: 'audio/wav' }));
  await page.addInitScript(([voices, fake, lang, muted]) => {
    window.__said = []; window.__played = []; window.__ended = 0;
    localStorage.setItem('gym-coach.lang', lang); localStorage.setItem('gym-coach.muted', muted ? '1' : '0');
    sessionStorage.setItem('gym-coach.intro', '1');
    if (fake) {
      const synth = { speaking: false, getVoices: () => voices, cancel() {}, addEventListener() {},
        speak(u) { if (u.text.trim()) window.__said.push(u.text); setTimeout(() => u.onend && u.onend(), 60); } };
      Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
      window.SpeechSynthesisUtterance = function (text) { this.text = text; };
    }
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (this.src.startsWith('blob:')) { window.__played.push(this.src); this.addEventListener('ended', () => { window.__ended = this.duration; }, { once: true }); }
      return play.call(this);
    };
  }, [PHONE, fake, lang, muted]);
  await page.goto(`${server.url}#/play/${ROUTINE}`);
  await page.locator('#player [data-act=start]').click();
  return page;
}
async function test(name, fn) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', locale: 'es-ES', hasTouch: true, serviceWorkers: 'block' });
  try { await fn(ctx); passed++; } catch (e) { fail(name, e); }
  await ctx.close();
}
const lang = (page) => page.evaluate(() => document.documentElement.lang);

await test('Start: the first lines play as recorded clips and the phone stays quiet', async (ctx) => {
  const page = await open(ctx);
  await page.waitForFunction(() => window.__played.length >= 1 && !document.querySelector('.mascot.talking'), null, { timeout: 8000 });
  await page.waitForTimeout(500);
  assert.deepEqual(await page.evaluate(() => window.__said), []);
  assert.deepEqual(page.errors, []);
});
await test('Catalan with no Catalan voice: the Spanish line, recorded', async (ctx) => {
  const page = await open(ctx, { lang: 'ca' });
  assert.equal(await lang(page), 'ca');
  await page.waitForFunction(() => window.__played.length >= 1, null, { timeout: 8000 });
  await page.waitForTimeout(800);
  assert.deepEqual(await page.evaluate(() => window.__said), [], 'the Spanish line names the exercise in Spanish, so it is recorded');
});
await test('English: his own recorded clips, and the phone stays quiet', async (ctx) => {
  const page = await open(ctx, { lang: 'en' });
  assert.equal(await lang(page), 'en');
  await page.waitForFunction(() => window.__played.length >= 1, null, { timeout: 8000 });
  await page.waitForTimeout(800);
  assert.deepEqual(await page.evaluate(() => window.__said), []);
});
await test('mute: nothing is said', async (ctx) => {
  const page = await open(ctx, { muted: true });
  await page.waitForTimeout(1500);
  assert.deepEqual(await page.evaluate(() => [window.__played.length, window.__said.length]), [0, 0]);
});
await test('a real recorded clip plays to the end', async (ctx) => {
  const page = await open(ctx, { fake: false });
  await page.waitForFunction(() => window.__ended > 0, null, { timeout: 15000 });
  assert.deepEqual(page.errors, []);
});

await browser.close();
await server.close();
console.log(`speech: ${passed} passed${failed ? `, ${failed} failed` : ''}`);
process.exit(failed ? 1 : 0);
