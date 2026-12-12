// The Road to Titan. XP outlives the 200-workout history, while today's checks come from the log.
(() => {
  const XP = 'gym-coach.xp', MASK = 'gym-coach.mask', PER_LEVEL = 50;
  const TEXT = {
    today: { es: 'Misiones de hoy', ca: 'Missions d’avui', en: 'Today’s missions' },
    level: { es: 'Nivel', ca: 'Nivell', en: 'Level' },
    masks: { es: 'Máscaras', ca: 'Màscares', en: 'Masks' },
    earned: { es: 'Desbloqueada', ca: 'Desbloquejada', en: 'Unlocked' },
    done: { es: 'Completada', ca: 'Completada', en: 'Completed' },
    guide: { es: 'Elige una misión o cualquier rutina. Ganas 5 XP por serie y 10 extra al completarlas todas.',
      ca: 'Tria una missió o qualsevol rutina. Guanyes 5 XP per sèrie i 10 més si les completes totes.',
      en: 'Pick a mission or any routine. Earn 5 XP per set and 10 extra for completing every set.' },
  };
  const masks = [
    { at: 0, name: { es: 'Oro', ca: 'Or', en: 'Gold' }, colors: ['#ffca37', '#ffe17f', '#d93642'] },
    { at: 50, name: { es: 'Glaciar', ca: 'Glacera', en: 'Glacier' }, colors: ['#55e4eb', '#cbffff', '#3853b9'] },
    { at: 150, name: { es: 'Fénix', ca: 'Fènix', en: 'Phoenix' }, colors: ['#ff6348', '#ffb060', '#ffdc56'] },
    { at: 300, name: { es: 'Eclipse', ca: 'Eclipsi', en: 'Eclipse' }, colors: ['#9363de', '#d1b3ff', '#32efd1'] },
  ];
  let store;
  const xp = () => {
    const n = Number(store.get(XP));
    return Number.isSafeInteger(n) && n > 0 ? n : 0;
  };
  const level = (n) => 1 + Math.floor(n / PER_LEVEL);
  function points({ steps, total, done }) {
    if (!Number.isSafeInteger(steps) || steps <= 0 || !Number.isSafeInteger(total) || steps > total) return 0;
    return steps * 5 + (done && steps === total ? 10 : 0);
  }
  function credit(entry) {
    const earned = points(entry);
    if (earned) store.set(XP, String(xp() + earned));
  }
  function wear(i) {
    if (!masks[i] || masks[i].at > xp()) return;
    const root = document.documentElement;
    root.dataset.mask = i;
    const [base, shine, trim] = masks[i].colors;
    root.style.setProperty('--mask-base', base);
    root.style.setProperty('--mask-shine', shine);
    root.style.setProperty('--mask-trim', trim);
  }
  function init(storage, log) {
    store = storage;
    if (store.get(XP) == null) store.set(XP, String(log.reduce((sum, e) => sum + points(e), 0)));
    const i = Number(store.get(MASK));
    wear(masks[i]?.at <= xp() ? i : 0);
  }
  function choose(button) {
    const i = Number(button.dataset.mask);
    if (!masks[i] || masks[i].at > xp()) return;
    store.set(MASK, String(i));
    wear(i);
    button.closest('.mission-masks').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === button));
  }
  function wardrobe(n, t) {
    return `<details class="mission-masks"><summary>${t(TEXT.masks)} · ${masks.filter((m) => n >= m.at).length}/${masks.length}</summary>
      <div class="mask-list">${masks.map((m, i) => {
        const [base, shine, trim] = m.colors;
        return `<button type="button" data-mask="${i}" aria-pressed="${document.documentElement.dataset.mask === String(i)}" ${n < m.at ? 'disabled' : ''}>
          <span aria-hidden="true" style="--mask-base:${base};--mask-shine:${shine};--mask-trim:${trim}">${Titan.head()}</span>
          ${t(m.name)}${n < m.at ? `<small>${m.at} XP</small>` : ''}</button>`;
      }).join('')}</div>
      <p><b>${n} XP</b> · ${t(TEXT.guide)}</p></details>`;
  }

  function hub({ routines, exercises }, log, t) {
    // Use the local calendar date, including on days when the clocks change.
    const today = new Date();
    const day = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86400000;
    const picks = [
      ['ct-despertar', 'micro-dosis', 'apreton-titan'][day % 3],
      ['despegue-titan', 'comodin-descarga', 'torre-suave'][day % 3],
      'codigo-titan',
    ];
    const n = xp();
    const missions = picks.map((id) => {
      const r = routines.find((x) => x.id === id);
      if (!r) return '';
      const items = Player.buildTimeline(r, exercises);
      const total = items.filter((it) => it.kind === 'work').length;
      const reward = points({ done: true, steps: total, total });
      const done = log.some((e) => e.routine === id && e.done && e.steps === e.total && new Date(e.at).toDateString() === today.toDateString());
      return `<a class="mission${done ? ' cleared' : ''}" data-mission="${id}" href="#/play/${id}">
        <span class="mission-time">${Player.fmtLen(Player.duration(items))}</span>
        <b>${Kit.esc(t(r.name))}</b>
        <span class="mission-prize">${done ? `<span aria-label="${t(TEXT.done)}" role="img">✓</span>` : `+${reward} XP`}</span>
        <span aria-hidden="true">›</span></a>`;
    }).join('');
    return `<section class="missions">
      <div class="mission-head"><h2>${t(TEXT.today)}</h2><span class="mission-level">${t(TEXT.level)} ${level(n)}</span></div>
      <div class="mission-xp"><span><i style="width:${(n % PER_LEVEL) * 100 / PER_LEVEL}%"></i></span>${n % PER_LEVEL} / ${PER_LEVEL} XP</div>
      ${missions}${wardrobe(n, t)}</section>`;
  }
  function rewardHTML(outcome, routine, lang, startingXP) {
    const earned = points(outcome);
    if (!earned) return '';
    const n = startingXP + earned;
    const unlocked = masks.filter((m) => startingXP < m.at && n >= m.at);
    return `<div class="mission-reward" data-xp="${earned}"><b>+${earned} XP</b> · ${TEXT.level[lang]} ${level(n) > level(startingXP) ? `${level(startingXP)} → ` : ''}${level(n)}
      ${unlocked.map((m) => `<small>★ ${TEXT.earned[lang]} · ${m.name[lang]}</small>`).join('')}</div>`;
  }
  // The share card rasterizes a standalone SVG without the page's mask styles.
  function shareMascot(pose) {
    const svg = Titan.svg(pose);
    const mask = masks[document.documentElement.dataset.mask];
    if (!mask || mask === masks[0]) return svg;
    const holder = document.createElement('template');
    holder.innerHTML = svg;
    for (const part of holder.content.querySelectorAll('.titan-face [fill]')) {
      const index = masks[0].colors.indexOf(part.getAttribute('fill'));
      if (index >= 0) part.setAttribute('fill', mask.colors[index]);
    }
    return holder.innerHTML;
  }
  window.Missions = { init, xp, credit, choose, hub, rewardHTML, shareMascot };
})();
