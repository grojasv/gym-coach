#!/usr/bin/env node
// Tests for the player's timeline (player.js buildTimeline), the progress rules (progress.js) and the backup round trip of
// this app's real keys (kit/backup.js, pure part). No dependencies.
//   node scripts/test.mjs
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const ROOT = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (f) => readFileSync(join(ROOT, f), 'utf8');
globalThis.window = globalThis; // the app's files are browser scripts that hang their API on window
globalThis.document = { addEventListener() {}, documentElement: { lang: 'es' } };
for (const f of ['detail.js', 'player.js', 'progress.js', 'kit/core.js', 'kit/backup.js']) vm.runInThisContext(read(f), { filename: f });
const { Player, Progress, Detail, Kit } = globalThis;

const exercises = JSON.parse(read('data/exercises.json'));
const routines = JSON.parse(read('data/routines.json'));
const byId = Object.fromEntries(routines.map((r) => [r.id, r]));
const expand = (r) => ({ ...r, blocks: r.blocks.flatMap((b) => (b.routine ? expand(byId[b.routine]).blocks : [b])) }); // as app.js resolveRoutines

let failed = 0, count = 0;
function test(name, fn) {
  count++;
  try { fn(); } catch (e) { failed++; console.error(`✗ ${name}\n  ${e.message.split('\n').join('\n  ')}`); }
}
const kinds = (items) => items.map((i) => (i.kind === 'work' ? i.exId : `${i.kind}${i.seconds ?? ''}`)).join(' ');

// ----- a small made-up routine: exact timeline -----
const EX = {
  a: { name: { es: 'A' }, equipment: ['floor'], effort: 'light' },
  b: { name: { es: 'B' }, equipment: ['floor'], effort: 'light' },
  d: { name: { es: 'D' }, equipment: ['dumbbells'], effort: 'normal' },
  p: { name: { es: 'P' }, equipment: ['pullup-bar'], effort: 'hard' },
  k: { name: { es: 'K' }, equipment: ['knee-raise'], effort: 'normal' },
};
const mini = { id: 'mini', prepare: 10, blocks: [
  { name: { es: 'One' }, rounds: 2, steps: [
    { exercise: 'a', mode: 'time', seconds: 30 },
    { exercise: 'd', mode: 'reps', reps: 10, repsMax: 12, estSeconds: 40, weight: true }] },
  { name: { es: 'Two' }, rounds: 1, steps: [
    { exercise: 'p', mode: 'reps', reps: 1, estSeconds: 10 },
    { exercise: 'k', mode: 'time', seconds: 20 }] },
] };
const m = Player.buildTimeline(mini, EX);
const rests = (items) => items.filter((i) => i.kind === 'rest').map((i) => `${i.rest}${i.seconds}`).join(' ');

test('order: prep, sets, a rest between every two sets, none at the end', () => {
  assert.equal(kinds(m), 'prep10 a rest30 d rest30 a rest30 d rest90 p rest45 k done');
});
test('rest types: in-block equipment change is between (not flow), new block on other kit is change, after hard is recover', () => {
  assert.equal(rests(m), 'between30 between30 between30 change90 recover45');
});
test('flow after a light move on the same kit; recover between sets of a hard one; a step can force a type or none', () => {
  const r = { blocks: [{ name: {}, rounds: 2, steps: [{ exercise: 'a', mode: 'time', seconds: 20 }, { exercise: 'b', mode: 'time', seconds: 20 }] },
    { name: {}, rounds: 2, steps: [{ exercise: 'p', mode: 'reps', reps: 3 }] },
    { name: {}, steps: [{ exercise: 'k', mode: 'time', seconds: 20, rest: 'none' }, { exercise: 'k', mode: 'time', seconds: 20, rest: 'flow' }, { exercise: 'd', mode: 'reps', reps: 5 }] }] };
  // a b a b | p p | k k d : floor → tower is a change; tower → tower in a new block (p → k) is by effort: recover.
  assert.equal(rests(Player.buildTimeline(r, EX)), 'flow10 flow10 flow10 change90 recover45 recover45 flow10');
});
test('the lengths are fixed per type', () => {
  assert.deepEqual(Player.REST, { change: 90, recover: 45, between: 30, flow: 10 });
});
test('duration is the sum of the steps, reps sets by their estimate', () => {
  assert.equal(Player.duration(m), 10 + 30 + 30 + 40 + 30 + 30 + 30 + 40 + 90 + 10 + 45 + 20);
});
test('rounds are numbered and each prep/rest knows the next set', () => {
  assert.deepEqual(m.filter((i) => i.exId === 'd').map((i) => `${i.round}/${i.rounds}`), ['1/2', '2/2']);
  assert.equal(m[0].next.exId, 'a');
  assert.equal(m[2].next.exId, 'd');
});
test('stations: set up before the first use, put away after the last; bar and knee raise are one tower', () => {
  assert.deepEqual(m[2].setUp, ['dumbbells']); // the rest before the first d
  assert.deepEqual(m[8].setUp, ['tower']); // the rest before p
  assert.deepEqual(m[8].putAway, ['dumbbells']); // the step after the last d
  assert.equal(m.filter((i) => i.setUp?.includes('tower')).length, 1);
  assert.equal(m.some((i) => i.putAway?.includes('tower')), false); // the routine ends on it
});
test('the dumbbell weight is asked once: on the first weighted set and the rest before it', () => {
  assert.deepEqual(m.map((i, n) => (i.askKg ? n : null)).filter((n) => n != null), [2, 3]);
});
test('a reps set with no estimate gets one: reps × 4 s, or 45 s to failure', () => {
  const r = { blocks: [{ name: {}, steps: [{ exercise: 'a', mode: 'reps', reps: 5 }, { exercise: 'a', mode: 'reps', toFailure: true }] }] };
  assert.deepEqual(Player.buildTimeline(r, EX).filter((i) => i.kind === 'work').map((i) => i.est), [20, 45]);
});
test('an unknown exercise throws', () => {
  assert.throws(() => Player.buildTimeline({ blocks: [{ name: {}, steps: [{ exercise: 'nope', mode: 'time', seconds: 5 }] }] }, EX));
});

// ----- every real routine: invariants -----
for (const r of routines.map(expand)) {
  const items = Player.buildTimeline(r, exercises);
  const work = items.filter((i) => i.kind === 'work');
  test(`${r.id}: shape`, () => {
    assert.equal(items.at(-1).kind, 'done');
    assert.equal(items.filter((i) => i.kind === 'done').length, 1);
    assert.equal(items.at(-2).kind, 'work', 'ends on a set, not a rest');
    items.forEach((it, n) => { if (it.kind === 'rest') assert.notEqual(items[n + 1].kind, 'rest', `two rests in a row at ${n}`); });
    assert.ok(work.length > 0);
    assert.ok(Player.duration(items) > 0 && Number.isInteger(Player.duration(items)));
  });
  test(`${r.id}: every prep and rest has a next set`, () => {
    items.filter((i) => i.kind !== 'work' && i.kind !== 'done').forEach((i) => assert.ok(i.next?.kind === 'work'));
  });
  test(`${r.id}: each station is set up once, before its first use, and put away at most once, after its last`, () => {
    const stations = [...new Set(work.map((i) => i.station).filter(Boolean))];
    for (const st of stations) {
      const first = items.findIndex((i) => i.station === st), last = items.findLastIndex((i) => i.station === st);
      const ups = items.map((i, n) => (i.setUp?.includes(st) ? n : -1)).filter((n) => n >= 0);
      const aways = items.map((i, n) => (i.putAway?.includes(st) ? n : -1)).filter((n) => n >= 0);
      assert.equal(ups.length, 1, `${st} set up ${ups.length} times`);
      assert.ok(ups[0] === first || ups[0] === first - 1, `${st} set up at ${ups[0]}, first use ${first}`);
      assert.ok(aways.length <= 1 && aways.every((n) => n === last + 1), `${st} put away at ${aways}, last use ${last}`);
    }
    work.forEach((i) => assert.equal(i.station, Detail.STATION[i.ex.equipment[0]] || null));
  });
  test(`${r.id}: the weight is asked exactly on the first dumbbell set`, () => {
    const first = items.findIndex((i) => i.kind === 'work' && i.weight);
    assert.deepEqual(items.map((i, n) => (i.kind === 'work' && i.askKg ? n : -1)).filter((n) => n >= 0), first < 0 ? [] : [first]);
  });
}
test('R1 is its phases, in order, sharing one get-ready', () => {
  const r1 = byId['codigo-titan'];
  const whole = Player.buildTimeline(expand(r1), exercises).filter((i) => i.kind === 'work').map((i) => i.exId);
  const parts = r1.blocks.flatMap((b) => Player.buildTimeline(expand(byId[b.routine]), exercises).filter((i) => i.kind === 'work').map((i) => i.exId));
  assert.deepEqual(whole, parts);
});

// ----- progress rules -----
const log = (...sessions) => sessions.map((results, n) => ({ at: `2026-11-${10 + n}T10:00:00Z`, routine: 'r', results })).reverse(); // newest first, as stored
test('progress: series are oldest first, capped, and sum the sets', () => {
  const s = Progress.series(log({ x: { sets: [10, 9] } }, { x: { sets: [12, 12], max: 12 } }, {}), 8);
  assert.deepEqual(s.x.map((e) => e.value), [19, 24]);
  assert.equal(Progress.series(log(...Array(10).fill({ x: { sets: [1] } })), 8).x.length, 8);
  assert.deepEqual(Progress.series([{ at: 'a', routine: 'r' }]), {}); // old entries have no results
});
test('progress: all singles twice in a row → try a double', () => {
  const ok = { p: { sets: [1, 1, 1], single: true } }, miss = { p: { sets: [1, 0, 1], single: true } };
  assert.equal(Progress.advice(Progress.series(log(ok, ok)).p), 'double');
  assert.equal(Progress.advice(Progress.series(log(ok, miss)).p), null);
  assert.equal(Progress.advice(Progress.series(log(miss, ok)).p), null);
  assert.equal(Progress.advice(Progress.series(log(ok)).p), null); // once is not enough
});
test('progress: the top of the range in every set twice in a row → harder', () => {
  const top = { d: { sets: [12, 12], max: 12 } }, short = { d: { sets: [12, 11], max: 12 } };
  assert.equal(Progress.advice(Progress.series(log(top, top)).d), 'top');
  assert.equal(Progress.advice(Progress.series(log(short, top)).d), null);
  assert.equal(Progress.advice(Progress.series(log({ d: { sets: [30] } }, { d: { sets: [30] } })).d), null); // no range, no rule
});
test('progress: latest is the newest result per exercise', () => {
  assert.deepEqual(Progress.latest(log({ x: { sets: [8] } }, { x: { sets: [9] } })).x.sets, [9]);
});

// ---------- backup: every key as the app writes it (raw strings, a cleared session '', the language from before 0.18) ----------
const memory = (o = {}) => { const m = new Map(Object.entries(o)); return { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null,
  getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), dump: () => Object.fromEntries([...m].sort()) }; };
const phone = { 'gym-coach.xp': '150', 'gym-coach.mask': '2', 'gym-coach.log': JSON.stringify([{ at: '2026-12-04T19:00:00.000Z', routine: 'despegue-titan', done: true, steps: 18, total: 18, weights: { dumbbells: 12 }, results: { 'flexiones-flecha': { sets: [10, 9, 8], max: 10 } } }]),
  'gym-coach.feel': '[{"at":"2026-12-04T19:00:00.000Z","routine":"despegue-titan","ex":"press-militar","v":"hard"}]', 'gym-coach.notes': '[]', 'gym-coach.session': '',
  'gym-coach.lang': 'es', 'gym-coach.muted': '1', 'gym-coach.open': '["r:more"]', 'gym-coach.newsSeen': '5', 'gym-coach.version': '0.17.0', 'gym-coach.backupAt': '"2026-12-01T10:00:00.000Z"',
  'other-app.log': '[1]' };
const OPTS = { id: 'gym-coach', prefix: 'gym-coach', skip: ['version', 'backupAt'] }; // app.json backup.skip, plus the kit's own note
test('backup: a file of this app\'s keys restores them byte for byte into an empty phone', () => {
  const file = JSON.parse(JSON.stringify(Kit.backup.pack(memory(phone), { ...OPTS, version: '0.18.0' })));
  assert.deepEqual(Kit.backup.check(file, { id: 'gym-coach' }).ok, true);
  assert.equal(file.raw.lang, 'es', 'a plain string travels as it is');
  assert.equal(file.raw.session, '', 'a cleared workout too');
  assert.ok(!('version' in file.data) && !('other-app.log' in file.data));
  const empty = memory({ 'gym-coach.version': '0.18.0', 'gym-coach.junk': '1' });
  Kit.backup.restore(empty, file, OPTS);
  const want = Object.fromEntries(Object.entries(phone).filter(([k]) => k.startsWith('gym-coach.') && !/\.(version|backupAt)$/.test(k)));
  const got = empty.dump();
  for (const [k, v] of Object.entries(want)) assert.equal(got[k], v, k);
  assert.equal(got['gym-coach.version'], '0.18.0', 'the running version is left alone');
  assert.equal(got['gym-coach.junk'], undefined, 'what the copy did not have is gone');
});
test('backup: another app\'s file is refused', () => {
  assert.equal(Kit.backup.check({ app: 'padel-score', data: {} }, { id: 'gym-coach' }).error, 'app');
  assert.equal(Kit.backup.check({ nope: 1 }, { id: 'gym-coach' }).error, 'shape');
});

// ----- the end of a workout: the motto never repeats the finish line (0.20.6: «técnica de cirujano» twice in a row) -----
test('end lines: after every finish line there is a motto that shares none of its words, in ES, CA and EN', () => {
  const lines = JSON.parse(read('data/lines.json'));
  const words = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z]+/).filter((w) => w.length >= 6);
  lines.finish.es.forEach((f, fi) => {
    const ok = Player.mottoChoices(lines, fi);
    assert.ok(ok.length > 0, `finish line ${fi} «${f}» leaves El Titán a motto`);
    for (const l of ['es', 'ca', 'en']) for (const j of ok) {
      const fw = new Set(words(lines.finish[l][fi]));
      assert.deepEqual(words(lines.motto[l][j]).filter((w) => fw.has(w)), [], `${l}: «${lines.finish[l][fi]}» then «${lines.motto[l][j]}»`);
    }
  });
  const surgeon = lines.finish.es.findIndex((f) => /cirujano/.test(f));
  assert.ok(surgeon >= 0 && Player.mottoChoices(lines, surgeon).every((j) => !/cirujano/i.test(lines.motto.es[j])), 'the surgeon finish line never gets the surgeon motto');
  assert.deepEqual(Player.mottoChoices({ finish: { es: ['Técnica de cirujano.'] }, motto: { es: ['¡Técnica de cirujano!'] } }, 0), [], 'no motto at all when each one would repeat it');
});

if (failed) { console.error(`\n✗ ${failed} of ${count} tests failed`); process.exit(1); }
console.log(`✓ ${count} tests`);
