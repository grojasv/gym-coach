// Every text El Titán may say, for the recording tool (kit/tools/speech.mjs; clips are per sentence). A text that is not here
// is read by the phone's voice. Built from the data with the player's own timeline (player.js buildTimeline), so a new routine,
// exercise or line is covered by running `npm run speech`.
//   phrases({ root, json, lines })   → { es: [...], ca: [...], en: [...] }
//   spoken(root)                     → every routine's timeline, item by item, with the texts the player can say there
//                                      (scripts/test-speech-app.mjs measures the coverage with it)
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

const LANGS = ['es', 'ca', 'en'];

// player.js and detail.js are browser scripts: run them in a sandbox and take Player, Detail and the player's TEXT strings.
function load(root) {
  const read = (f) => readFileSync(join(root, f), 'utf8');
  const box = { document: { addEventListener() {}, documentElement: { lang: 'es' } } };
  box.window = box;
  vm.createContext(box);
  for (const f of ['detail.js', 'player.js']) vm.runInContext(read(f), box, { filename: f });
  const TEXT = vm.runInNewContext(`(${read('player.js').match(/const TEXT = (\{[\s\S]*?\n {2}\});/)[1]})`);
  const json = (f) => JSON.parse(read(f));
  return { Player: box.Player, Detail: box.Detail, TEXT, exercises: json('data/exercises.json'), routines: json('data/routines.json'), lines: json('data/lines.json') };
}
// A block { routine } is replaced by that routine's blocks, as app.js resolveRoutines does.
function resolve(routines) {
  const byId = Object.fromEntries(routines.map((r) => [r.id, r]));
  const expand = (r) => r.blocks.flatMap((b) => (b.routine ? expand(byId[b.routine]) : [b]));
  return routines.map((r) => ({ ...r, blocks: expand(r) }));
}
const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (_, k) => vars?.[k] ?? '');

// What the player can say on each item, in each language: the same choices as player.js enter(), tick() and maybeTip(),
// with every line of a pool (the player picks one at random).
export function spoken(root) {
  const { Player, Detail, TEXT, exercises, routines, lines } = load(root);
  const out = [];
  for (const r of resolve(routines)) {
    for (const it of Player.buildTimeline(r, exercises)) {
      const says = Object.fromEntries(LANGS.map((l) => [l, []]));
      for (const l of LANGS) {
        const t = (o) => (o && (o[l] ?? o.es)) || '';
        const key = (k, vars) => { for (const s of lines[k]?.[l] || []) says[l].push(fill(s, vars)); };
        const STN = (st) => t(Detail.STATION_NAME?.[st]) || st;
        const equip = () => { (it.putAway || []).forEach((st) => key('equipAway', { x: STN(st) })); (it.setUp || []).forEach((st) => key('equipSet', { x: STN(st) })); };
        const tips = (ex) => { for (const s of ex?.cues?.[l] || []) says[l].push(s); };
        if (it.kind === 'prep') { if (it.seconds >= 15) key('start'); key('prep', { name: it.next ? t(it.next.ex.name) : '' }); equip(); }
        else if (it.kind === 'work') {
          equip();
          if (it.mode === 'reps') {
            if (it.toFailure) says[l].push(t(TEXT.toFailureHint));
            else if (it.reps === 1 && !it.repsMax && lines.repsOne) key('repsOne');
            else key('repsGo', { reps: it.repsMax ? `${it.reps} ${t(TEXT.to)} ${it.repsMax}` : it.reps });
            says[l].push(t(TEXT.failSay)); // the ✗ button on a reps set
          } else if (!it.cues.length) key('go');
          for (const c of it.cues || []) says[l].push(t(c.text));
          if (!it.cues.length && it.seconds >= 20) key('halfway');
          if (!it.cues.length && it.seconds >= 12) key('last3');
          tips(it.ex);
        } else if (it.kind === 'rest') {
          const nx = it.next, name = nx ? t(nx.ex.name) : '';
          if (it.rest === 'flow') { if (nx) key('flow', { name }); }
          else if (it.rest === 'recover') { key('recover'); if (nx) key('sameAgain', { n: nx.round, total: nx.rounds }); }
          else { key('roundDone'); equip(); key(it.rest === 'change' ? 'water' : 'rest'); if (nx) key('nextUp', { name }); tips(nx?.ex); }
        } else if (it.kind === 'done') { key('finish'); key('motto'); }
        key('paused'); // the pause button, on any item
      }
      out.push({ routine: r.id, kind: it.kind, says });
    }
  }
  return out;
}

export default function phrases({ root }) {
  const all = Object.fromEntries(LANGS.map((l) => [l, new Set()]));
  for (const item of spoken(root)) for (const l of LANGS) for (const s of item.says[l]) all[l].add(s);
  // Lines with no placeholder, whatever the player does with them (hello, ready…), so a pool used later is already recorded.
  const { lines } = load(root);
  for (const pool of Object.values(lines)) for (const l of LANGS) for (const s of pool[l] || []) if (!/\{\w+\}/.test(s)) all[l].add(s);
  return Object.fromEntries(LANGS.map((l) => [l, [...all[l]]]));
}
