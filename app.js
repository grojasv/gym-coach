// Gym Coach: the hub (routines, exercise library, history) and the shell, on the RV Labs kit (kit/, see docs/DEVELOPMENT.md):
// the kit does the shared parts (languages, footer, install, What's new, updates, backup, costumes, secrets, sounds, share cards),
// this file the app's own.
// No build step; data in data/*.json; the player lives in player.js and El Titán in mascot.js.
(() => {
  const VERSION = '0.24.0'; // keep in sync with CHANGELOG.md and CACHE in sw.js
  // The names below come from app.json (node kit/tools/app-json.mjs checks that they agree).
  const ID = 'gym-coach'; // the repo name: intro key, cache name, URL
  const STORE = 'gym-coach'; // the storage prefix of every key (never rename it: players' data lives under it)
  const NAME = 'Gym Coach';
  const LANGS = ['es', 'ca', 'en'];
  Kit.config({ id: ID, name: NAME, version: VERSION, prefix: STORE });
  const LOG_KEY = 'gym-coach.log';
  const FEEL_KEY = 'gym-coach.feel';
  const NOTE_KEY = 'gym-coach.notes'; // 📝 notes written mid-workout, to copy and paste to Claude
  const EASY_IN_A_ROW = 2; // an exercise marked easy this many times in a row is a level-up candidate

  const TEXT = {
    routines: { es: 'Rutinas', ca: 'Rutines', en: 'Routines' },
    library: { es: 'Ejercicios', ca: 'Exercicis', en: 'Exercises' },
    history: { es: 'Historial', ca: 'Historial', en: 'History' },
    noHistory: { es: 'Aún no hay entrenos. ¡El ring te espera!', ca: 'Encara no hi ha entrenaments. El ring t’espera!', en: 'No workouts yet. The ring is waiting!' },
    play: { es: 'Entrenar', ca: 'Entrena', en: 'Train' },
    sets: { es: 'series', ca: 'sèries', en: 'sets' },
    set: { es: 'serie', ca: 'sèrie', en: 'set' },
    last: { es: 'Última vez', ca: 'Última vegada', en: 'Last time' },
    back: { es: '‹ Volver', ca: '‹ Torna', en: '‹ Back' },
    done: { es: 'completo', ca: 'complet', en: 'complete' },
    partial: { es: 'parcial', ca: 'parcial', en: 'partial' },
    notFound: { es: 'No encontrado.', ca: 'No trobat.', en: 'Not found.' },
    loadError: { es: 'No se han podido cargar los datos.', ca: 'No s’han pogut carregar les dades.', en: 'Couldn’t load the data.' },
    disclaimer: { es: 'No es consejo médico. Si algo duele, para.', ca: 'No és consell mèdic. Si alguna cosa fa mal, atura’t.', en: 'Not medical advice. If something hurts, stop.' },
    more: { es: 'Más rutinas', ca: 'Més rutines', en: 'More routines' },
    up: { es: 'subir', ca: 'pujar', en: 'level up' },
    toLevel: { es: 'Para subir', ca: 'Per pujar', en: 'To level up' },
    toLevelHint: { es: 'Los marcaste fáciles 2 veces seguidas. Ajústalos y pulsa ✓.', ca: 'Els vas marcar fàcils 2 vegades seguides. Ajusta’ls i prem ✓.', en: 'You marked these easy twice in a row. Adjust them, then tap ✓.' },
    easyTimes: { es: 'Fácil ×{n}', ca: 'Fàcil ×{n}', en: 'Easy ×{n}' },
    adjusted: { es: 'Ajustado', ca: 'Ajustat', en: 'Adjusted' },
    progress: { es: 'Progreso', ca: 'Progrés', en: 'Progress' },
    progressHint: { es: 'Lo que marcas en cada serie: dominadas que salen y repeticiones hechas.', ca: 'El que marques a cada sèrie: dominades que surten i repeticions fetes.', en: 'What you log on each set: pull-ups you get and reps done.' },
    ofSingles: { es: '{a} de {b}', ca: '{a} de {b}', en: '{a} of {b}' },
    repsTotal: { es: '{n} reps', ca: '{n} reps', en: '{n} reps' },
    adviceDouble: { es: '⬆ Todas salieron 2 veces seguidas: toca probar dobles. Dímelo.', ca: '⬆ Totes han sortit 2 vegades seguides: toca provar dobles. Digues-m’ho.', en: '⬆ Every single came out twice in a row: time to try doubles. Tell me.' },
    adviceTop: { es: '⬆ Tope del rango 2 veces seguidas: toca hacerlo más duro. Dímelo.', ca: '⬆ Màxim del rang 2 vegades seguides: toca fer-ho més dur. Digues-m’ho.', en: '⬆ Top of the range twice in a row: time to make it harder. Tell me.' },
    pending: { es: 'Entreno a medias', ca: 'Entrenament a mitges', en: 'Workout in progress' },
    pendingAt: { es: 'serie {n} de {total}', ca: 'sèrie {n} de {total}', en: 'set {n} of {total}' },
    resume: { es: 'Continuar', ca: 'Continua', en: 'Continue' },
    discard: { es: 'Descartar', ca: 'Descarta', en: 'Discard' },
    notes: { es: 'Notas', ca: 'Notes', en: 'Notes' },
    notesHint: { es: 'Lo que apuntaste con 📝 durante el entreno. Cópialo y pásamelo.', ca: 'El que vas apuntar amb 📝 durant l’entrenament. Copia-ho i passa-m’ho.', en: 'What you wrote with 📝 during workouts. Copy it and send it to me.' },
    copy: { es: 'Copiar todo', ca: 'Copia-ho tot', en: 'Copy all' },
    copied: { es: '¡Copiado!', ca: 'Copiat!', en: 'Copied!' },
    clear: { es: 'Borrar', ca: 'Esborra', en: 'Clear' },
    clearAsk: { es: '¿Borrar todas las notas?', ca: 'Vols esborrar totes les notes?', en: 'Clear all notes?' },
    noteRest: { es: 'descanso {s} s', ca: 'descans {s} s', en: 'rest {s} s' },
    noteAfter: { es: 'tras', ca: 'després de', en: 'after' },
    noteBetween: { es: 'entre series de', ca: 'entre sèries de', en: 'between sets of' },
    noteBefore: { es: 'antes de', ca: 'abans de', en: 'before' },
    notePrep: { es: 'preparación', ca: 'preparació', en: 'get ready' },
    round: { es: 'ronda', ca: 'ronda', en: 'round' },
    tagEasy: { es: 'Fácil', ca: 'Fàcil', en: 'Easy' },
    tagHard: { es: 'Duro', ca: 'Dur', en: 'Hard' },
    tagShort: { es: 'Corto', ca: 'Curt', en: 'Too short' },
    tagLong: { es: 'Largo', ca: 'Llarg', en: 'Too long' },
    hello: { es: '¡Qué pasa, fiera! ¡A darle con todo!', ca: 'Què passa, fiera? A donar-ho tot!', en: 'What’s up, beast? Let’s give it everything!' },
    updated: { es: '¡Versión {v} en el ring, fiera! Ya estás al día.', ca: 'Versió {v} al ring, fiera! Ja estàs al dia.', en: 'Version {v} is in the ring, beast! You’re up to date.' },
    bkWorkouts: { es: '{n} entrenos en el historial', ca: '{n} entrenaments a l’historial', en: '{n} workouts in the history' },
    bkKg: { es: 'Mancuernas: {kg} kg', ca: 'Manuelles: {kg} kg', en: 'Dumbbells: {kg} kg' },
    bkMarks: { es: '{n} marcas de nivel (fácil, duro)', ca: '{n} marques de nivell (fàcil, dur)', en: '{n} level marks (easy, hard)' },
    bkNotes: { es: '{n} notas', ca: '{n} notes', en: '{n} notes' },
    bkSession: { es: 'Un entreno a medias', ca: 'Un entrenament a mitges', en: 'A workout in progress' },
    mute: { es: 'Sonido y voz', ca: 'So i veu', en: 'Sound and voice' }, // the same name as the player's 🔊/🔇 (player.js)
  };
  const EQUIP = Detail.EQUIP; // shared with the player's info overlay (detail.js)

  // The app's own keys (history, marks, notes, the workout in progress) keep their raw strings, read and written by full key;
  // the kit's keys (lang, newsSeen, version, backupAt) go through Kit.store under the same prefix, which reads both shapes.
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  };
  const kstore = Kit.store(STORE);

  // ---------- sound (kit/sound.js): El Titán's jingle (app.json "sound": a brass fanfare) and the kit's palette ----------
  // Moments only: the jingle when he is tapped on the hub, the win (a fanfare that ends on his jingle) when a workout is
  // finished (player.js), success and notice for the secrets, error when a backup cannot be read. Ordinary taps stay silent.
  // One mute, gym-coach.muted: the 🔊/🔇 in the hub's top bar and the player's are the same setting (the player reads it when it
  // opens, the top bar whenever the hub is drawn). It silences his voice, these sounds and their vibration. The workout's timing
  // beeps are the player's own (player.js) and keep playing, as before: they are the clock.
  const MUTE_KEY = 'gym-coach.muted';
  const isMuted = () => store.get(MUTE_KEY) === '1';
  Kit.sound?.start({ muted: isMuted });
  // The kit's secrets and backup ask window.Sound for the names they used before the palette; ordinary taps (export) stay silent.
  const ALIAS = { tada: 'success', chime: 'notice', oops: 'error' };
  window.Sound = { play: (n) => (ALIAS[n] ? Kit.sound?.play(ALIAS[n]) || 0 : 0) };
  // The share card of a finished workout (player.js, kit/share.js): the text that goes with the image invites to train, not play.
  Kit.strings({ shPlay: { es: 'Entrena tú también con El Titán en {name}: {url}', ca: 'Entrena tu també amb el Titan a {name}: {url}', en: 'Train with El Titán too on {name}: {url}' } });
  const returning = store.get('gym-coach.lang') != null; // saved on every open, so this player has been here before
  // Languages: the saved choice, else the phone's, else Spanish. The switch in the header, <html lang>, the kit's own strings.
  const L = Kit.i18n({ langs: LANGS, store: kstore });
  const t = (o) => L.t(o);
  const esc = Kit.esc;
  const $ = (id) => document.getElementById(id);
  const view = $('view'), playerEl = $('player'), foot = $('foot');

  const openSet = new Set((() => { try { return JSON.parse(store.get('gym-coach.open') || '[]'); } catch { return []; } })());
  view.addEventListener('toggle', (e) => {
    const k = e.target.dataset?.key; if (!k) return;
    if (e.target.open) openSet.add(k); else openSet.delete(k);
    store.set('gym-coach.open', JSON.stringify([...openSet]));
  }, true);

  // El Titán says a line: in the hub's bubble when it is on screen, else in the kit's toast (backup messages, secret lines).
  function say(text) {
    const b = !player && view.querySelector('.hero .bubble');
    if (b) { b.textContent = text; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } else Kit.toast(text); // the kit's pop: a new line grows out of the tail
  }
  Kit.config({ say });

  let data = null; // { exercises, routines, lines }; routines have their includes resolved

  // A block may be { "routine": "<id>" }: it is replaced by that routine's blocks (SPEC § routines).
  function resolveRoutines(list) {
    const byId = Object.fromEntries(list.map((r) => [r.id, r]));
    const expand = (r, seen) => r.blocks.flatMap((b) => {
      if (!b.routine) return [b];
      const sub = byId[b.routine];
      if (!sub || seen.includes(sub.id)) throw new Error(`Bad include ${b.routine} in ${r.id}`);
      return expand(sub, [...seen, sub.id]);
    });
    return list.map((r) => ({ ...r, includes: r.blocks.filter((b) => b.routine).map((b) => b.routine), blocks: expand(r, [r.id]) }));
  }
  let player = null;

  // ---------- history ----------
  const readLog = () => { try { return JSON.parse(store.get(LOG_KEY) || '[]'); } catch { return []; } };
  function addLog(entry) {
    store.set(LOG_KEY, JSON.stringify([entry, ...readLog()].slice(0, 200)));
    Missions.credit(entry);
  }
  // Level-up marks (SPEC § Level-up marks): gym-coach.feel is [{ at, routine, ex, v: easy|ok|hard|adjusted }], newest first.
  const readFeel = () => { try { return JSON.parse(store.get(FEEL_KEY) || '[]'); } catch { return []; } };
  const writeFeel = (list) => store.set(FEEL_KEY, JSON.stringify(list.sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 500)));
  function setFeel(routine, ex, v, at) {
    const list = readFeel().filter((f) => !(f.at === at && f.ex === ex)); // re-rating in the same session replaces it
    if (v) list.push({ at, routine, ex, v });
    writeFeel(list);
  }
  // ex id → { easy: count in a row, routines: [ids] } for exercises whose latest ratings are easy N times in a row.
  function candidates() {
    const run = {}, stopped = new Set();
    for (const f of readFeel()) {
      if (stopped.has(f.ex)) continue;
      if (f.v !== 'easy') { stopped.add(f.ex); continue; }
      const c = (run[f.ex] ||= { easy: 0, routines: [] });
      c.easy++; if (!c.routines.includes(f.routine)) c.routines.push(f.routine);
    }
    return Object.fromEntries(Object.entries(run).filter(([id, c]) => c.easy >= EASY_IN_A_ROW && data.exercises[id]));
  }
  const upTag = () => `<span class="up" title="${esc(t(TEXT.toLevel))}">⬆ ${esc(t(TEXT.up))}</span>`;
  // The one dumbbell weight: the newest logged one (older entries only have per-exercise weights).
  function lastKg(log = readLog()) {
    for (const e of log) {
      const w = e.weights || {};
      if (w.dumbbells != null) return w.dumbbells;
      const v = Object.values(w).find((x) => typeof x === 'number');
      if (v != null) return v;
    }
    return '';
  }
  // ---------- workout in progress (SPEC § Resume) ----------
  function pendingSession() {
    try {
      const v = JSON.parse(store.get(Player.SESSION_KEY) || 'null');
      return v && Date.now() - v.at < Player.RESUME_MAX && data.routines.some((r) => r.id === v.routine) ? v : null;
    } catch { return null; }
  }
  // A saved workout that is too old to resume still counts: it goes to the history as partial.
  function settleSession(force = false) {
    let v = null;
    try { v = JSON.parse(store.get(Player.SESSION_KEY) || 'null'); } catch { /* unreadable: drop it */ }
    if (!v || (!force && Date.now() - v.at < Player.RESUME_MAX)) return;
    if (v.steps > 0) addLog({ at: new Date(v.at).toISOString(), routine: v.routine, done: false, steps: v.steps, total: v.total, weights: v.weights || {}, results: v.results || {} });
    store.set(Player.SESSION_KEY, '');
  }
  function pendingSection() {
    const v = pendingSession(); if (!v) return '';
    const r = data.routines.find((x) => x.id === v.routine);
    return `<section class="card pending"><h3>⏸ ${esc(t(TEXT.pending))}</h3>
      <p>${num('R', r.n)}${esc(t(r.name))} · ${esc(t(TEXT.pendingAt).replace('{n}', v.set).replace('{total}', v.sets))}</p>
      <p class="notes-btns"><a class="btn small go" href="#/play/${encodeURIComponent(r.id)}">▶ ${esc(t(TEXT.resume))}</a>
        <button type="button" class="btn small ghost" data-discard>${esc(t(TEXT.discard))}</button></p></section>`;
  }
  view.addEventListener('click', (e) => {
    if (!e.target.closest('[data-discard]')) return;
    settleSession(true); renderHub();
  });
  // ---------- progress (SPEC § Progress) ----------
  function spark(values) {
    if (values.length < 2) return '';
    const max = Math.max(...values, 1), W = 64, H = 22;
    const pts = values.map((v, i) => `${(2 + (i * (W - 4)) / (values.length - 1)).toFixed(1)},${(H - 3 - (v / max) * (H - 6)).toFixed(1)}`);
    const [lx, ly] = pts[pts.length - 1].split(',');
    return `<svg class="spark" viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline points="${pts.join(' ')}"/><circle cx="${lx}" cy="${ly}" r="2.5"/></svg>`;
  }
  function progressSection() {
    const all = Progress.series(readLog());
    const ids = Object.keys(all).filter((id) => data.exercises[id])
      .sort((a, b) => (all[b].at(-1).single - all[a].at(-1).single) || data.exercises[a].n - data.exercises[b].n);
    if (!ids.length) return '';
    return `<h2 class="sec">📈 ${esc(t(TEXT.progress))}</h2>
      <section class="card progress-list"><p class="muted">${esc(t(TEXT.progressHint))}</p>
        <ul>${ids.map((id) => {
          const list = all[id], last = list.at(-1), tip = Progress.advice(list);
          const now = last.single ? t(TEXT.ofSingles).replace('{a}', last.value).replace('{b}', last.sets.length)
            : `${t(TEXT.repsTotal).replace('{n}', last.value)}${last.sets.length > 1 ? ` (${last.sets.join(' · ')})` : ''}`;
          return `<li><a href="#/ex/${encodeURIComponent(id)}">${num('E', data.exercises[id].n)}${esc(t(data.exercises[id].name))}</a>
            ${spark(list.map((x) => x.value))}<span class="now">${esc(now)}${last.max ? ` <small>/ ${last.max}</small>` : ''}</span>
            ${tip ? `<span class="tip">${esc(t(tip === 'double' ? TEXT.adviceDouble : TEXT.adviceTop))}</span>` : ''}</li>`;
        }).join('')}</ul></section>`;
  }
  // ---------- notes ----------
  const readNotes = () => { try { return JSON.parse(store.get(NOTE_KEY) || '[]'); } catch { return []; } };
  function addNote(n) { store.set(NOTE_KEY, JSON.stringify([n, ...readNotes()].slice(0, 300))); }
  const exLabel = (id) => { const ex = id && data.exercises[id]; return ex ? `E${ex.n} ${t(ex.name)}` : ''; };
  // One line per note, oldest first, written to be pasted straight into a chat with Claude.
  function noteLine(n) {
    const r = data.routines.find((x) => x.id === n.routine);
    const where = n.kind === 'rest'
      ? `${t(TEXT.noteRest).replace('{s}', n.seconds)} ${n.prev === n.ex ? `${t(TEXT.noteBetween)} ${exLabel(n.ex)}`
        : `${n.prev ? `${t(TEXT.noteAfter)} ${exLabel(n.prev)} ` : ''}${t(TEXT.noteBefore)} ${exLabel(n.ex)}`}`
      : n.kind === 'prep' ? `${t(TEXT.notePrep)} ${t(TEXT.noteBefore)} ${exLabel(n.ex)}` : exLabel(n.ex);
    const tag = n.tag ? t(TEXT['tag' + n.tag[0].toUpperCase() + n.tag.slice(1)]) : '';
    return [dateFmt(n.at), r ? `R${r.n}` : n.routine, where, n.rounds > 1 ? `${t(TEXT.round)} ${n.round}/${n.rounds}` : '', tag, n.text ? `«${n.text}»` : '']
      .filter(Boolean).join(' · ');
  }
  function notesSection() {
    const notes = readNotes();
    if (!notes.length) return '';
    return `<h2 class="sec">📝 ${esc(t(TEXT.notes))}</h2>
      <section class="card notes"><p class="muted">${esc(t(TEXT.notesHint))}</p>
        <ul>${notes.map((n) => `<li>${esc(noteLine(n))}</li>`).join('')}</ul>
        <p class="notes-btns"><button type="button" class="btn small" data-notes="copy">📋 ${esc(t(TEXT.copy))}</button>
          <button type="button" class="btn small ghost" data-notes="clear">${esc(t(TEXT.clear))}</button></p></section>`;
  }
  view.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-notes]'); if (!b) return;
    if (b.dataset.notes === 'clear') {
      if (!confirm(t(TEXT.clearAsk))) return;
      store.set(NOTE_KEY, '[]'); renderHub(); return;
    }
    const text = readNotes().slice().reverse().map(noteLine).join('\n');
    try { await navigator.clipboard.writeText(text); }
    catch { const ta = Object.assign(document.createElement('textarea'), { value: text }); document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
    b.textContent = `✓ ${t(TEXT.copied)}`;
  });
  const dateFmt = (iso) => new Intl.DateTimeFormat(Kit.locale(L.lang), { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

  // ---------- views ----------
  Kit.config({ mascot: () => window.Titan.svg('idle') }); // who asks to turn a phone on its side (kit/turn.js)
  const mascot = (pose) => (window.Titan ? window.Titan.svg(pose) : '<div class="mascot-fallback">🦾</div>');
  // Equipment a routine needs, in EQUIP order; floor-only routines show "Floor".
  function routineEquipment(r) {
    const used = new Set(r.blocks.flatMap((b) => b.steps.flatMap((s) => data.exercises[s.exercise]?.equipment || [])));
    const list = Object.keys(EQUIP).filter((e) => used.has(e) && e !== 'floor');
    return list.length ? list : ['floor'];
  }
  function routineCard(r, group) {
    const items = Player.buildTimeline(r, data.exercises);
    const sets = items.filter((i) => i.kind === 'work').length;
    const last = readLog().find((e) => e.routine === r.id);
    return `<a class="card routine c-${group?.color || 'red'}" href="#/play/${encodeURIComponent(r.id)}">
      <div class="r-head"><div><h3>${num('R', r.n)}${esc(t(r.name))}</h3>${r.subtitle ? `<p class="sub">${esc(t(r.subtitle))}</p>` : ''}</div>
        <span class="pill">${Player.fmtLen(Player.duration(items))}</span></div>
      <p class="chips">${routineEquipment(r).map((e) => `<span class="chip">${esc(t(EQUIP[e]))}</span>`).join('')}${(() => {
        const ups = new Set(r.blocks.flatMap((b) => b.steps.map((s) => s.exercise)).filter((id) => cand[id])).size;
        return ups ? `<span class="up">⬆ ${ups}</span>` : ''; })()}</p>
      <div class="r-foot"><span>${sets} ${esc(t(sets === 1 ? TEXT.set : TEXT.sets))}${last ? ` · ${esc(t(TEXT.last))}: ${esc(dateFmt(last.at))}` : ''}</span>
        <span class="btn small go">▶ ${esc(t(TEXT.play))}</span></div></a>`;
  }
  // Stable reference numbers (E7, R3) so exercises and routines can be named in a request. See SPEC § Numbers.
  const num = (p, n) => (n ? `<span class="num">${p}${n}</span>` : '');
  // Folding sections: routines by data/groups.json, exercises by main equipment. Open ones are remembered.
  const section = (key, title, count, body, cls = '') => `<details class="group ${cls}" data-key="${key}"${openSet.has(key) ? ' open' : ''}>
    <summary>${title} <span class="pill">${count}</span></summary>${body}</details>`;
  let cand = {};
  function levelUpSection() {
    const ids = Object.keys(cand).sort((a, b) => data.exercises[a].n - data.exercises[b].n);
    if (!ids.length) return '';
    const rn = (rid) => { const r = data.routines.find((x) => x.id === rid); return r?.n ? `R${r.n}` : rid; };
    return `<h2 class="sec">⬆ ${esc(t(TEXT.toLevel))}</h2>
      <div class="card levelup"><p class="muted">${esc(t(TEXT.toLevelHint))}</p><ul>${ids.map((id) => `<li>
        <a href="#/ex/${encodeURIComponent(id)}">${num('E', data.exercises[id].n)}${esc(t(data.exercises[id].name))}</a>
        <span class="muted">${esc(t(TEXT.easyTimes).replace('{n}', cand[id].easy))} · ${esc(cand[id].routines.map(rn).join(', '))}</span>
        <button type="button" class="btn small" data-adjusted="${esc(id)}">✓ ${esc(t(TEXT.adjusted))}</button></li>`).join('')}</ul></div>`;
  }
  view.addEventListener('click', (e) => {
    const b = e.target.closest('[data-adjusted]'); if (!b) return;
    const list = readFeel(); list.push({ at: new Date().toISOString(), routine: null, ex: b.dataset.adjusted, v: 'adjusted' }); writeFeel(list);
    hubState.y = window.scrollY; renderHub(); window.scrollTo(0, hubState.y);
  });
  // Main routines (pinned group) sit open on top; the other groups fold inside "Más rutinas". See SPEC § groups.
  function groupSection(g) {
    const list = data.routines.filter((r) => r.group === g.id);
    if (!list.length) return '';
    const lens = list.map((r) => Player.fmtLen(Player.duration(Player.buildTimeline(r, data.exercises)))).join(' · ');
    return section(`r:${g.id}`, `<span class="g-emoji" aria-hidden="true">${g.emoji}</span><span class="g-title">${esc(t(g.name))}<small>${esc(lens)}</small></span>`,
      list.length, `<div class="list">${list.map((r) => routineCard(r, g)).join('')}</div>`, `g-${g.color}`);
  }
  function renderHub() {
    hubState.day = new Date().toDateString();
    settleSession();
    cand = candidates();
    const history = readLog(), log = history.slice(0, 5);
    const helloPool = data.lines?.hello?.[L.lang];
    // Right after an update El Titán says which version is running, once; otherwise a random hello.
    const hello = justUpdated ? t(TEXT.updated).replace('{v}', VERSION)
      : helloPool?.length ? helloPool[Math.floor(Math.random() * helloPool.length)] : t(TEXT.hello);
    justUpdated = false;
    const fresh = news.fresh();
    view.innerHTML = `
      <section class="hero">
        <div class="mascot pose-idle" id="heroMascot">${mascot('idle')}</div>
        <p class="bubble kit-bubble" data-tail="left" id="bubble">${esc(hello)}</p>
      </section>
      ${fresh ? `<a class="card news-card" href="#/news"><span class="pill">${esc(Kit.t('newsFresh'))}</span>
        <span><span aria-hidden="true">${esc(fresh.emoji)}</span> ${esc(t(fresh.text))}</span></a>` : ''}
      ${pendingSection()}
      ${Missions.hub(data, history, t)}
      ${levelUpSection()}
      <h2 class="sec">${esc(t(TEXT.routines))}</h2>
      ${data.groups.filter((g) => g.pinned).map((g) => {
        const list = data.routines.filter((r) => r.group === g.id);
        return list.length ? `<div class="list pinned">${list.map((r) => routineCard(r, g)).join('')}</div>` : '';
      }).join('')}
      ${(() => {
        const more = data.groups.filter((g) => !g.pinned).map(groupSection).join('');
        const n = data.routines.filter((r) => !data.groups.find((g) => g.id === r.group)?.pinned).length;
        return more ? section('r:more', `<span class="g-emoji" aria-hidden="true">📦</span><span class="g-title">${esc(t(TEXT.more))}</span>`, n, `<div class="more-groups">${more}</div>`, 'more') : '';
      })()}
      ${progressSection()}
      <h2 class="sec">${esc(t(TEXT.library))}</h2>
      ${Object.keys(EQUIP).map((eq) => {
        const group = Object.entries(data.exercises).filter(([, ex]) => ex.equipment[0] === eq);
        if (!group.length) return '';
        return section(`e:${eq}`, `<span class="g-title">${esc(t(EQUIP[eq]))}</span>`, group.length,
          `<div class="list grid">${group.map(([id, ex]) => `
            <a class="card ex" href="#/ex/${encodeURIComponent(id)}"><h3>${num('E', ex.n)}${esc(t(ex.name))}</h3>${cand[id] ? upTag() : ''}
              <p>${ex.equipment.map((e) => esc(t(EQUIP[e]) || e)).join(' · ')}</p></a>`).join('')}</div>`);
      }).join('')}
      ${notesSection()}
      <h2 class="sec">${esc(t(TEXT.history))}</h2>
      ${log.length ? `<ul class="card history">${log.map((e) => {
        const r = data.routines.find((x) => x.id === e.routine);
        return `<li><span>${esc(dateFmt(e.at))}</span><b>${esc(r ? t(r.name) : e.routine)}</b>
          <span class="tag ${e.done ? 'ok' : ''}">${e.steps}/${e.total} ${esc(t(e.done ? TEXT.done : TEXT.partial))}</span></li>`;
      }).join('')}</ul>` : `<p class="empty">${esc(t(TEXT.noHistory))}</p>`}`;
    view.querySelector('.mission-masks').addEventListener('click', (e) => {
      const button = e.target.closest('button[data-mask]');
      if (button) Missions.choose(button);
    });
    $('heroMascot').addEventListener('click', (e) => {
      const m = e.currentTarget; m.classList.remove('wiggle'); void m.offsetWidth; m.classList.add('wiggle');
      Kit.sound?.play('jingle'); // his jingle; five quick taps still play it once (the kit never starts it on top of itself)
    });
  }
  function renderExercise(id) {
    const ex = data.exercises[id];
    if (!ex) { view.innerHTML = `<p class="empty">${esc(t(TEXT.notFound))}</p>`; return; }
    view.innerHTML = `
      <a class="back" href="#/">${esc(t(TEXT.back))}</a>
      <article class="card detail">${Detail.html(ex, L.lang, { extraChips: candidates()[id] ? upTag() : '' })}
      </article>`;
  }
  // ---------- What's new (data/news.json, for players, newest first) and the changelog (CHANGELOG.md, technical): kit/news.js ----------
  // Kit.news keeps gym-coach.newsSeen (the newest entry seen) and draws the entries; the page keeps the app's own heading and link.
  let news = Kit.news.create({ items: [], store: kstore }); // filled once data/news.json is in
  function renderNews() {
    news.markSeen();
    renderFoot();
    view.innerHTML = `<a class="back" href="#/">${esc(t(TEXT.back))}</a>
      <h2 class="sec">${esc(Kit.t('news'))}</h2>
      ${news.list()}
      <p class="news-more"><a href="#/changelog">${esc(Kit.t('changelog'))}</a></p>`;
  }
  const renderChangelog = () => Kit.news.changelog(view, { url: 'CHANGELOG.md', back: '#/news' });

  // A bonus opens an existing routine's briefing. The victory is logged before the link can be followed.
  function bonusRound(routine, result) {
    if (!result.steps || result.steps !== result.total || routine.id === 'ct-calma') return '';
    const hasStretches = routine.blocks.some((b) => b.steps.some((s) => s.exercise === 'estiramiento-dorsal'));
    const coolDown = routine.id === 'ct-despertar' || (!hasStretches && routineEquipment(routine).includes('pullup-bar'));
    const bonus = data.routines.find((r) => r.id === (coolDown ? 'ct-calma' : 'ct-despertar'));
    const length = Player.fmtLen(Player.duration(Player.buildTimeline(bonus, data.exercises)));
    const label = t({ es: 'Ronda extra opcional', ca: 'Ronda extra opcional', en: 'Optional bonus round' });
    const kit = routineEquipment(bonus).map((e) => t(EQUIP[e])).join(' · ');
    return `<a class="btn bonus-round" href="#/play/${bonus.id}">
      <strong>${label} · ${length}</strong><span>${esc(t(bonus.name))} · ${esc(kit)} →</span></a>`;
  }
  function openPlayer(id) {
    const routine = data.routines.find((r) => r.id === id);
    if (!routine) { location.hash = '#/'; return; }
    document.body.classList.add('playing');
    playerEl.hidden = false;
    const startingXP = Missions.xp();
    player = Player.open(playerEl, {
      rewardHTML: (result) => Missions.rewardHTML(result, routine, L.lang, startingXP) + bonusRound(routine, result),
      routine, exercises: data.exercises, lines: data.lines, getLang: () => L.lang, store, lastKg: lastKg(), lastResults: Progress.latest(readLog()),
      onFinish: (r) => addLog({ at: new Date().toISOString(), routine: id, ...r }),
      onFeel: (ex, v, at) => setFeel(id, ex, v, at),
      onNote: addNote,
      onExit: () => { player = null; location.hash = '#/'; },
    });
    player.id = id;
  }
  function closePlayer() {
    if (player) { const p = player; player = null; p.close(true); }
    playerEl.hidden = true; playerEl.innerHTML = '';
    document.body.classList.remove('playing');
  }

  // The hub keeps its scroll position and open library groups when you visit an exercise or a routine and come back.
  const hubState = { y: 0 };
  let onHub = false;
  document.addEventListener('visibilitychange', () => {
    // An installed app can stay open overnight. Refresh the daily choices when it comes back.
    if (onHub && !document.hidden && hubState.day !== new Date().toDateString()) renderHub();
  });
  function saveHub() {
    if (!onHub) return;
    hubState.y = window.scrollY;
    onHub = false;
  }

  function route() {
    if (!data) return;
    saveHub();
    const [, kind, id] = location.hash.match(/^#\/(\w+)\/(.+)$/) || [];
    // The phone's back button mid-workout: first it closes an open ⓘ / 📝 overlay, then it asks before leaving.
    if (kind !== 'play' && player?.isActive()) {
      const back = () => history.pushState(null, '', `#/play/${encodeURIComponent(player.id)}`);
      if (player.closeOverlay()) { back(); return; }
      if (!confirm(Player.exitAsk())) { back(); return; }
    }
    if (kind === 'play') {
      const rid = decodeURIComponent(id);
      if (player?.id !== rid) { closePlayer(); openPlayer(rid); }
      return;
    }
    closePlayer();
    renderMute(); // the player's 🔊/🔇 may have changed it
    if (Kit.update.apply()) return; // a new version arrived during a workout: it runs now, between workouts
    if (kind === 'ex') { renderExercise(decodeURIComponent(id)); window.scrollTo(0, 0); return; }
    const page = location.hash.match(/^#\/(news|changelog)$/)?.[1];
    if (page) { (page === 'news' ? renderNews : renderChangelog)(); window.scrollTo(0, 0); return; }
    renderHub();
    onHub = true;
    window.scrollTo(0, hubState.y);
  }

  // ---------- shell: the footer (kit/footer.js) with the install button (kit/install.js) ----------
  // The disclaimer on top, the install button and its help (the iPhone steps on an iPhone), then one quiet line:
  // "Gym Coach v… · What's new • · More · RV Labs". More opens the kit's sheet (Your data: backup and restore).
  // Drawn once the data is in (or failed), as before.
  let footer = null;
  function renderFoot() {
    // The kit redraws it on a language change (it watches <html lang>); render() is for the news dot.
    if (!footer) footer = Kit.footer.mount(foot, { name: NAME, version: VERSION, installClass: 'btn small', before: () => `<p class="disclaimer">${esc(t(TEXT.disclaimer))}</p>`, news: { href: '#/news', unseen: () => news.unseen() } });
    else footer.render();
  }

  // ---------- the mute in the top bar: the same gym-coach.muted as the player's 🔊/🔇 (pressed = sound on, as there) ----------
  // The top bar is hidden while the player is open, so the two never show at once; route() draws it again on the way back.
  // The tap itself stays silent; muting stops whatever is sounding (the jingle, a line).
  const muteBtn = $('muteBtn');
  function renderMute() {
    const m = isMuted();
    muteBtn.textContent = m ? '🔇' : '🔊';
    muteBtn.classList.toggle('off', m);
    muteBtn.setAttribute('aria-pressed', String(!m));
    muteBtn.setAttribute('aria-label', t(TEXT.mute));
    muteBtn.title = t(TEXT.mute);
  }
  muteBtn.addEventListener('click', () => {
    const m = !isMuted();
    store.set(MUTE_KEY, m ? '1' : '0');
    if (m) { Kit.sound?.stop(); Kit.speech?.stop(); }
    renderMute();
  });
  window.addEventListener('storage', (e) => { if (e.key === MUTE_KEY || e.key === null) renderMute(); }); // another tab, a restore
  renderMute();

  // The language switch (kit/i18n.js): it saves the choice, sets <html lang> and marks the button; the app draws again.
  L.switcher(document.querySelector('.langs'));
  L.onChange(() => { renderMute(); if (player) player.rerender(); else route(); });
  window.addEventListener('hashchange', route);

  // ---------- updates (kit/update.js) ----------
  // The kit checks for a new version whenever the app comes back to the screen and reloads once when it takes over, but
  // never while the player is open (a workout running, paused or on its end screen): route() reloads once it closes
  // (Kit.update.apply). The workout in progress is saved on every step anyway. Not on the very first install either.
  Kit.update.start({ isBusy: () => !!player });

  // ---------- seasonal costumes (kit/season.js): a Santa hat in December, and so on. app.json "costume" says where they go on
  // El Titán (inside his face group, so a hat follows every pose); every Titán drawn later (hub, player, intro) is dressed too.
  Kit.season.start();

  // ---------- backup and restore (kit/backup.js): "Your data" in the footer's More sheet ----------
  // Every key under gym-coach. (history with its weights and results, level marks, notes, the workout in progress, the
  // language, open sections, mute, What's new seen) except gym-coach.version (app.json backup.skip), so a restore never
  // claims an update. describe() says what a file holds before it replaces anything.
  Kit.backup.start({
    describe: (d) => {
      const n = (x) => (Array.isArray(x) ? x.length : 0);
      const kg = lastKg(Array.isArray(d.log) ? d.log : []);
      return [Kit.fill(t(TEXT.bkWorkouts), { n: n(d.log) }), kg !== '' && Kit.fill(t(TEXT.bkKg), { kg }),
        n(d.feel) && Kit.fill(t(TEXT.bkMarks), { n: n(d.feel) }), n(d.notes) && Kit.fill(t(TEXT.bkNotes), { n: n(d.notes) }),
        d.session && typeof d.session === 'object' && t(TEXT.bkSession)];
    },
  });

  // ---------- secrets (kit/secrets.js): five quick taps on El Titán, the Konami code or a long press on the version ----------
  // The kit only listens: every tap still strikes a pose (fx.js). Never while the player is open (Kit.update.isBusy).
  // The lines are the "secret" pool of data/lines.json, never the same one twice in a row.
  let lastSecret = -1;
  Kit.secrets.start({
    mascot: '#heroMascot',
    line: () => {
      const pool = data?.lines?.secret?.[L.lang] || data?.lines?.secret?.es || [];
      if (!pool.length) return '';
      let i = Math.floor(Math.random() * pool.length);
      if (pool.length > 1 && i === lastSecret) i = (i + 1) % pool.length;
      lastSecret = i;
      return pool[i];
    },
  });
  let justUpdated = false; // true once after the running version changed (never on a first visit)

  const get = (f) => fetch(`data/${f}`, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(f); return r.json(); });
  Promise.all([get('exercises.json'), get('routines.json'), get('groups.json'), get('lines.json').catch(() => ({})), get('news.json').catch(() => [])])
    .then(([exercises, routines, groups, lines, list]) => {
      data = { exercises, routines: resolveRoutines(routines), groups, lines };
      Missions.init(store, readLog());
      justUpdated = Kit.update.justUpdated({ version: VERSION, store: kstore, key: 'version' }); // gym-coach.version, as before
      // A first visit counts every entry as seen: nothing is new to a new player. A player who was here before What's new
      // existed gets the newest entry as new.
      news = Kit.news.create({ items: list, store: kstore, returning, itemClass: 'card' }); // the app's poster card look, on purpose
      L.set(L.lang); // saves the language on every open (the "returning" test above) and draws the app
      renderFoot(); // the footer, with the news dot now that the news are in
    })
    .catch(() => { view.innerHTML = `<p class="empty">⚠️ ${esc(t(TEXT.loadError))}</p>`; renderFoot(); });
})();
