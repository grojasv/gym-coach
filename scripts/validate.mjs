#!/usr/bin/env node
// Checks the data, the version and the shell. No dependencies.   node scripts/validate.mjs
// - data/*.json against the rules in SPEC.md: all three languages, spoken-line rules, cue timing, stable numbers;
//   data/news.json (What's new): newest first, each entry tied to a CHANGELOG.md release
// - one version in app.js, the newest CHANGELOG.md entry and the service worker's cache name (gym-coach-<version>)
// - every file in the service worker's SHELL exists, and every file index.html loads is in SHELL
// - index.html has the tags in the RV Labs conventions, the manifest is complete, and icons/og.png is 1200 × 630
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkIcons } from '../kit/tools/icons.mjs';
import { langProblems } from '../kit/tools/langs.mjs';
import { bubbleProblems } from '../kit/tools/bubble.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = join(ROOT, 'data');
const read = (f) => JSON.parse(readFileSync(join(DATA, f), 'utf8'));
const LANGS = ['es', 'ca', 'en'];
const EQUIPMENT = ['pullup-bar', 'dip-bars', 'knee-raise', 'rower', 'dumbbells', 'handgrip', 'ab-wheel', 'floor'];
const errors = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const words = (s) => s.trim().split(/\s+/).length;
// Spoken length of a line, in seconds: conservative for the slowest language (SPEC § Cue rules). Measured on desktop
// voices at rate 1.05: 2 to 3 words/s, slower with commas, plus about half a second per line.
const sayTime = (o) => 0.5 + Math.max(...LANGS.map((l) => (o?.[l] ? words(o[l]) : 0))) / 2.2;
// Text-to-speech reads symbols badly ("3 s", "45°", "60%"): spoken text spells them out.
const SYMBOL = /[°%]|\d\s*s\b/;
function spoken(where, o) {
  for (const l of LANGS) [].concat(o?.[l] || []).forEach((x, i) => { if (SYMBOL.test(x)) err(`${where}.${l}[${i}]`, `symbol in spoken text: "${x}"`); });
}

function localized(where, o, { list = false, maxWords } = {}) {
  if (!o || typeof o !== 'object') return err(where, 'missing');
  for (const l of LANGS) {
    const v = o[l];
    if (list) {
      if (!Array.isArray(v) || !v.length) { err(where, `no ${l} list`); continue; }
      v.forEach((x, i) => { if (typeof x !== 'string' || !x.trim()) err(`${where}.${l}[${i}]`, 'empty');
        else if (maxWords && words(x) > maxWords) err(`${where}.${l}[${i}]`, `${words(x)} words > ${maxWords}`); });
      if (v.length !== o.es?.length) err(where, `${l} has ${v.length} items, es has ${o.es?.length}`);
    } else if (typeof v !== 'string' || !v.trim()) err(where, `no ${l}`);
    else if (maxWords && words(v) > maxWords) err(`${where}.${l}`, `${words(v)} words > ${maxWords}`);
  }
}

const exercises = read('exercises.json');
for (const [id, ex] of Object.entries(exercises)) {
  const w = `exercise ${id}`;
  if (!/^[a-z0-9-]+$/.test(id)) err(w, 'id must be kebab-case');
  localized(`${w}.name`, ex.name);
  localized(`${w}.how`, ex.how);
  localized(`${w}.cues`, ex.cues, { list: true, maxWords: 14 });
  spoken(`${w}.cues`, ex.cues); // also spoken as tips during rests and reps sets
  localized(`${w}.mistakes`, ex.mistakes, { list: true, maxWords: 14 });
  if (ex.targets) localized(`${w}.targets`, ex.targets, { list: true });
  if (ex.safety) localized(`${w}.safety`, ex.safety);
  if (!Array.isArray(ex.equipment) || !ex.equipment.length) err(w, 'no equipment');
  else ex.equipment.forEach((e) => { if (!EQUIPMENT.includes(e)) err(w, `unknown equipment ${e}`); });
  if (!['light', 'normal', 'hard'].includes(ex.effort)) err(w, 'effort must be light, normal or hard (it sets the rest after it)');
}

// Stable reference numbers: E<n> for exercises, R<n> for routines. Unique; new items take the next free number.
const uniqueNums = (kind, list) => {
  const seen = new Map();
  list.forEach(([id, n]) => {
    if (!Number.isInteger(n) || n < 1) err(`${kind} ${id}`, 'n must be a positive integer');
    else if (seen.has(n)) err(`${kind} ${id}`, `n ${n} already used by ${seen.get(n)}`); else seen.set(n, id);
  });
};
uniqueNums('exercise', Object.entries(exercises).map(([id, ex]) => [id, ex.n]));

const groups = read('groups.json');
const COLORS = ['red', 'gold', 'teal', 'green'];
groups.forEach((g) => { localized(`group ${g.id}.name`, g.name); if (!g.emoji) err(`group ${g.id}`, 'no emoji'); if (!COLORS.includes(g.color)) err(`group ${g.id}`, `color must be one of ${COLORS}`); });

const routines = read('routines.json');
const ids = new Set();
for (const r of routines) {
  const w = `routine ${r.id}`;
  if (ids.has(r.id)) err(w, 'duplicate id'); ids.add(r.id);
  localized(`${w}.name`, r.name);
  localized(`${w}.summary`, r.summary);
  if (r.subtitle) localized(`${w}.subtitle`, r.subtitle);
  if (!groups.some((g) => g.id === r.group)) err(w, `group ${r.group} not in groups.json`);
  (r.blocks || []).forEach((b, bi) => {
    if (b.routine) { if (!routines.some((x) => x.id === b.routine)) err(`${w}.blocks[${bi}]`, `includes unknown routine ${b.routine}`); return; }
    localized(`${w}.blocks[${bi}].name`, b.name);
    if ('restBetweenRounds' in b) err(`${w}.blocks[${bi}]`, 'restBetweenRounds is gone: rests come from their type (SPEC § Rest types)');
    (b.steps || []).forEach((s, si) => {
      const sw = `${w}.blocks[${bi}].steps[${si}]`;
      if (!exercises[s.exercise]) err(sw, `unknown exercise ${s.exercise}`);
      if (s.mode === 'time') {
        if (!(s.seconds > 0)) err(sw, 'time step needs seconds');
        const limit = s.beeps === false ? s.seconds : s.seconds - 3;
        (s.cues || []).forEach((c, ci) => {
          localized(`${sw}.cues[${ci}].text`, c.text, { maxWords: 12 });
          if (!(c.at >= 0 && c.at < limit)) err(`${sw}.cues[${ci}]`, `at ${c.at} must be in [0, ${limit})`);
        });
        const ats = (s.cues || []).map((c) => c.at);
        if (ats.some((a, i) => i && a <= ats[i - 1])) err(sw, 'cue times must increase');
        // Each cue must be said before the next one starts, and the last before the countdown (or the end).
        (s.cues || []).forEach((c, ci) => {
          spoken(`${sw}.cues[${ci}].text`, c.text);
          const end = c.at + sayTime(c.text), next = s.cues[ci + 1]?.at ?? limit;
          if (end > next + 0.05) err(`${sw}.cues[${ci}]`, `takes ~${sayTime(c.text).toFixed(1)} s to say, ends at ${end.toFixed(1)} > ${next}`);
        });
      } else if (s.mode === 'reps') {
        if (!(s.reps > 0) && !s.toFailure) err(sw, 'reps step needs reps or toFailure');
        if (s.cues?.length) err(sw, 'reps steps take no timed cues');
        if (s.repsMax != null && !(s.repsMax > s.reps)) err(sw, 'repsMax must be above reps');
      } else err(sw, `mode must be time or reps, got ${s.mode}`);
      // Rests are worked out by the player (SPEC § Rest types); a step can only force a type.
      if (s.rest != null && !['change', 'recover', 'between', 'flow', 'none'].includes(s.rest)) err(sw, `rest must be change, recover, between, flow or none, got ${s.rest}`);
      if ('restAfter' in s) err(sw, 'restAfter is gone: rests come from their type (SPEC § Rest types)');
    });
  });
}
uniqueNums('routine', routines.map((r) => [r.id, r.n]));
// No include cycles.
const byId = Object.fromEntries(routines.map((r) => [r.id, r]));
const walk = (id, seen) => (byId[id]?.blocks || []).forEach((b) => {
  if (!b.routine) return;
  if (seen.includes(b.routine)) err(`routine ${seen[0]}`, `include cycle via ${b.routine}`); else walk(b.routine, [...seen, b.routine]);
});
routines.forEach((r) => walk(r.id, [r.id]));

const KEYS = ['hello', 'start', 'prep', 'go', 'halfway', 'last3', 'repsGo', 'repsDone', 'rest', 'water', 'recover', 'sameAgain', 'flow', 'nextUp', 'roundDone', 'finish', 'motto', 'paused', 'ready', 'repsOne', 'equipSet', 'equipAway', 'secret'];
const lines = read('lines.json');
for (const k of KEYS) { localized(`lines.${k}`, lines[k], { list: true, maxWords: 18 }); spoken(`lines.${k}`, lines[k]); }
LANGS.forEach((l) => {
  ['nextUp', 'flow'].forEach((k) => (lines[k]?.[l] || []).forEach((x, i) => { if (!x.includes('{name}')) err(`lines.${k}.${l}[${i}]`, 'needs {name}'); }));
  (lines.sameAgain?.[l] || []).forEach((x, i) => { if (!x.includes('{n}') || !x.includes('{total}')) err(`lines.sameAgain.${l}[${i}]`, 'needs {n} and {total}'); });
  (lines.repsGo?.[l] || []).forEach((x, i) => { if (!x.includes('{reps}')) err(`lines.repsGo.${l}[${i}]`, 'needs {reps}'); });
});

// ---------- the version, the id and the changelog ----------
const ID = 'gym-coach'; // the repo name: storage prefix, intro key (kit/intro.js data-id) and cache name
const file = (f) => readFileSync(join(ROOT, f), 'utf8');
const app = file('app.js'), sw = file('sw.js'), html = file('index.html'), changelog = file('CHANGELOG.md');
const VERSION = app.match(/const VERSION = '([^']+)'/)?.[1];
// Gym Coach's headings use an em dash (## [x.y.z] — YYYY-MM-DD); a plain hyphen is accepted too.
const releases = [...changelog.matchAll(/^## \[(\d+\.\d+\.\d+)\] [—-] (\d{4}-\d{2}-\d{2})$/gm)].map((m) => m[1]);
const CACHE = sw.match(/const CACHE = '([^']+)'/)?.[1];
if (!/^\d+\.\d+\.\d+$/.test(VERSION || '')) err('app.js', `VERSION ${VERSION} is not x.y.z`);
if (releases[0] !== VERSION) err('app.js', `VERSION ${VERSION} != newest CHANGELOG.md entry ${releases[0]} (heading: ## [x.y.z] — YYYY-MM-DD)`);
if (CACHE !== `${ID}-${VERSION}`) err('sw.js', `CACHE ${CACHE} != ${ID}-${VERSION}`);

// ---------- What's new (data/news.json): short, for players, newest first, each tied to a released version ----------
const news = read('news.json');
const dates = Object.fromEntries([...changelog.matchAll(/^## \[(\d+\.\d+\.\d+)\] [—-] (\d{4}-\d{2}-\d{2})$/gm)].map((m) => [m[1], m[2]]));
if (!Array.isArray(news) || !news.length) err('news.json', 'must be a non-empty list');
else news.forEach((n, i) => {
  const w = `news[${i}]`;
  if (!Number.isInteger(n.id) || n.id < 1) err(w, 'id must be a positive integer');
  if (i && !(n.id < news[i - 1].id)) err(w, `ids go newest first and are never reused (${n.id} after ${news[i - 1].id})`);
  if (!dates[n.version]) err(w, `version ${n.version} is not in CHANGELOG.md`);
  else if (n.date !== dates[n.version]) err(w, `date ${n.date} != ${dates[n.version]}, the date of ${n.version} in CHANGELOG.md`);
  if (typeof n.emoji !== 'string' || !n.emoji.trim()) err(w, 'no emoji');
  localized(`${w}.text`, n.text, { maxWords: 30 });
});
if (JSON.parse(file('package.json')).name !== ID) err('package.json', `name must be ${ID}`);
const introTag = html.match(/<script src="kit\/intro\.js" data-id="([^"]+)"><\/script>/);
if (!introTag || introTag[1] !== ID) err('index.html', `the intro is decided in <head> by <script src="kit/intro.js" data-id="${ID}"> (key '${ID}.intro')`);
else if (html.indexOf(introTag[0]) > html.search(/<header|<main/) || html.indexOf(introTag[0]) > html.indexOf('rel="stylesheet"')) err('index.html', 'kit/intro.js must load before the stylesheets and the content (decided before the first paint)');

// ---------- the service worker's file list ----------
const shell = JSON.parse(`[${sw.match(/const SHELL = \[([\s\S]*?)\];/)?.[1].replace(/'/g, '"') || ''}]`);
if (!shell.length) err('sw.js', 'no SHELL list');
for (const f of shell) if (f !== './' && !existsSync(join(ROOT, f))) err('sw.js SHELL', `${f} does not exist`);
const loaded = [...html.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+)"/g)].map((m) => m[1]).filter((u) => !/^https?:/.test(u));
for (const f of loaded) if (!shell.includes(f)) err('index.html', `loads ${f}, which is not in sw.js SHELL`);
for (const f of readdirSync(DATA).filter((x) => x.endsWith('.json'))) if (!shell.includes(`data/${f}`)) err('sw.js SHELL', `data/${f} is missing`);

// ---------- index.html: browser-facing conventions ----------
const tag = (re, what) => { const m = html.match(re); if (!m) err('index.html', `no ${what}`); return m?.[1]; };
if (/(?:src|href)="\//.test(html)) err('index.html', 'an absolute path (/…): use relative paths, the app is served from https://gym.rvlabs.app/ and must not depend on where it lives');
tag(/<html lang="(es|ca|en)"/, '<html lang> set to the default language');
tag(/name="viewport" content="[^"]*viewport-fit=cover/, 'viewport with viewport-fit=cover (safe areas)');
const title = tag(/<title>([^<]+)<\/title>/, '<title>');
if (title && !/^.+ · .+$/.test(title)) err('index.html', `<title> must be "Name · Mascot", is "${title}"`);
const description = tag(/<meta name="description" content="([^"]{20,})">/, 'meta description (one sentence)');
tag(/<meta name="theme-color" content="(#\w+)" media="\(prefers-color-scheme: light\)">/, 'light theme-color');
tag(/<meta name="theme-color" content="(#\w+)" media="\(prefers-color-scheme: dark\)">/, 'dark theme-color');
tag(/<link rel="icon" href="(icons\/icon\.svg)" type="image\/svg\+xml">/, 'SVG favicon icons/icon.svg');
tag(/<link rel="icon" href="(icons\/[\w-]+\.png)" type="image\/png"/, 'PNG favicon fallback');
tag(/<link rel="apple-touch-icon" href="([^"]+)">/, 'apple-touch-icon');
tag(/<link rel="manifest" href="(manifest\.webmanifest)">/, 'manifest link');
const ogUrl = tag(/<meta property="og:url" content="(https:\/\/[^"]+\/)">/, 'og:url');
const appUrl = JSON.parse(file('app.json')).url;
if (ogUrl && ogUrl !== appUrl) err('index.html', `og:url ${ogUrl} != app.json url ${appUrl}`);
tag(/<meta property="og:type" content="(website)">/, 'og:type website');
if (tag(/<meta property="og:title" content="([^"]+)">/, 'og:title') !== title) err('index.html', 'og:title must match <title>');
tag(/<meta property="og:description" content="([^"]+)">/, 'og:description');
const ogImage = tag(/<meta property="og:image" content="([^"]+)">/, 'og:image');
if (ogImage && !ogImage.startsWith(`${ogUrl}icons/og.png`)) err('index.html', `og:image must be ${ogUrl}icons/og.png (absolute)`);
tag(/<meta property="og:image:width" content="(1200)">/, 'og:image:width 1200');
tag(/<meta property="og:image:height" content="(630)">/, 'og:image:height 630');
tag(/<meta name="twitter:card" content="(summary_large_image)">/, 'twitter:card summary_large_image');
const png = (f) => { const b = readFileSync(join(ROOT, f)); return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`; };
if (!existsSync(join(ROOT, 'icons/og.png'))) err('icons/og.png', 'missing');
else if (png('icons/og.png') !== '1200x630') err('icons/og.png', `is ${png('icons/og.png')}, not 1200x630`);

// ---------- the language switch and the bubble (kit 1.5): the kit's, the app sets only tokens ----------
const ownOf = (ext) => readdirSync(ROOT).filter((x) => x.endsWith(ext) && x !== 'sw.js').map((f) => readFileSync(join(ROOT, f), 'utf8')).join('\n');
for (const m of langProblems({ html, js: ownOf('.js'), css: ownOf('.css') })) err('language switch', m);
for (const m of bubbleProblems({ html, js: ownOf('.js'), css: ownOf('.css') })) err('speech bubble', m);
if (!/class="[^"]*\bkit-bubble\b[^"]*" data-tail="left"/.test(app)) err('app.js', 'the hub\'s bubble must be the kit\'s: <p class="bubble kit-bubble" data-tail="left">');

// ---------- manifest ----------
const manifest = JSON.parse(file('manifest.webmanifest'));
for (const k of ['name', 'short_name', 'description', 'start_url', 'scope', 'display', 'background_color', 'theme_color']) if (!manifest[k]) err('manifest', `no ${k}`);
if (manifest.start_url !== './' || manifest.scope !== './') err('manifest', 'start_url and scope must be "./"');
if (description && manifest.description !== description) err('manifest', 'description must match the meta description in index.html');
for (const i of manifest.icons || []) if (!existsSync(join(ROOT, i.src))) err('manifest', `${i.src} does not exist`);
if (!(manifest.icons || []).some((i) => i.purpose === 'maskable')) err('manifest', 'no maskable icon');
for (const m of checkIcons(ROOT)) err('icons', m);

if (errors.length) { console.error(errors.join('\n')); console.error(`\n✗ ${errors.length} problem(s)`); process.exit(1); }
console.log(`✓ ${Object.keys(exercises).length} exercises, ${routines.length} routines, ${KEYS.length} line pools; version ${VERSION}, ${shell.length} shell files`);
