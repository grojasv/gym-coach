// The opponent is a view of the existing workout. A timed set previews its damage
// as it runs. Only the player's completed indices bank hits across steps/resumes.
(() => {
  const rivals = [
    ['El Gigante', '#b384ff', '#7543be', 'M9 33 2 6 24 20 M71 33 78 6 56 20'],
    ['El Kraken', '#3cdddb', '#147496', 'M15 42Q-3 29 8 9L25 25 M65 42Q83 29 72 9L55 25'],
    ['El Volcán', '#ff884d', '#c32945', 'M14 30 9 10 29 17 40 2 51 17 71 10 66 30'],
  ];
  const copy = {
    en: {
      boss: 'Boss', hint: 'Each set chips away at the boss. Finish all sets to win!',
      phases: ['Armor', 'Rage', 'Final phase'], breaks: ['Armor broken!', 'Final phase!'],
      won: 'Defeated', left: 'HP left',
    },
    es: {
      boss: 'Jefe', hint: 'Cada serie le quita vida. ¡Completa todas para vencer!',
      phases: ['Armadura', 'Furia', 'Fase final'], breaks: ['¡Sin armadura!', '¡Fase final!'],
      won: 'Derrotado', left: 'Vida restante',
    },
    ca: {
      boss: 'Cap', hint: 'Cada sèrie li treu vida. Completa-les totes per vèncer!',
      phases: ['Armadura', 'Fúria', 'Fase final'], breaks: ['Sense armadura!', 'Fase final!'],
      won: 'Derrotat', left: 'Vida restant',
    },
  };

  function mask([, light, dark, crest]) {
    return `<svg class="boss-mask" viewBox="0 0 80 80" aria-hidden="true">
      <g stroke="#10162d" stroke-width="4" stroke-linejoin="round" fill="${light}">
        <path d="${crest}" fill="#ffca37"/>
        <path d="M10 32Q11 12 40 12T70 32L67 57 51 73H29L13 57Z"/>
        <path fill="${dark}" stroke="none" d="M12 30 35 44 40 69 45 44 68 30 65 56 50 71H30L15 56Z"/>
        <path fill="#fff3cd" d="M16 33 36 42Q18 54 16 33ZM64 33 44 42Q62 54 64 33Z"/>
        <path fill="#10162d" d="M25 57 33 51H47L55 57 49 65H31Z"/>
        <path stroke="none" fill="white" d="M30 56H50L46 62 43 57H37L34 62Z"/>
        <path class="boss-gem" fill="#ffda50" d="M40 14 49 23 40 35 31 23Z"/>
        <path class="boss-crack" fill="none" d="M44 11 35 24 44 26 38 36"/>
      </g></svg>`;
  }

  function create(routine, items, done, lang) {
    const rival = rivals[routine.id === 'codigo-titan' ? 0 : items.some(i => i.seconds >= 600 && i.kind === 'work') ? 1 : 2];
    const name = rival[0], face = mask(rival);
    const words = () => copy[lang()] || copy.es;
    const weight = items.map(i => i.kind === 'work' ? i.est : 0);
    const sets = weight.filter(Boolean).length;
    const total = weight.reduce((a, b) => a + b, 0);
    let bank = 0, lastPhase = 1, lastStrike = 0;

    function panel(result) {
      const { boss, hint, won, left } = words();
      const victory = result && bank === total;
      const title = result ? (victory ? won : left) : boss;
      const state = result ? `data-won="${victory}"` : '';
      return `<div class="boss-card ${result ? 'boss-result' : 'boss-intro'}" ${state}>
        ${face}<div><strong>${title} · ${result && !victory ? hp(bank) + '%' : name}</strong>
        ${result ? '' : `<span>${hint}</span>`}</div></div>`;
    }
    const hp = damage => Math.ceil((total - damage) * 100 / total);
    const phase = damage => Math.min(3, 1 + Math.floor(3 * damage / total));
    function hud(index, hit) {
      bank = [...done].reduce((sum, i) => sum + weight[i], 0);
      if (items[index].kind === 'done') return '';
      const p = phase(bank), health = hp(bank);
      const changed = hit && p > lastPhase;
      lastPhase = p;
      lastStrike = 0;
      return `<div class="boss-hud${hit ? ' boss-hit' : ''}${changed ? ' boss-break' : ''}" data-phase="${p}" data-hp="${health}">
        ${face}<div class="boss-status">
          <div class="boss-row"><strong>${name}</strong><span class="boss-phase">${words().phases[p - 1]} · ${p}/3</span>
            <b class="boss-flash">${changed ? words().breaks[p - 2] : ''}</b></div>
          <div class="boss-meter" role="progressbar" aria-label="${name}" aria-valuenow="${health}" aria-valuemin="0" aria-valuemax="100">
            <i style="width:${100 - 100 * bank / total}%"></i>
          </div>
        </div><div class="boss-score"><b class="boss-hp">${health}%</b><span>✓ ${done.size}/${sets}</span></div></div>`;
    }
    function update(root, index, elapsed, animate = true) {
      if (!weight[index] || done.has(index)) return;
      const bar = root.querySelector('.boss-hud');
      if (!bar) return;
      const damage = bank + Math.min(weight[index], Math.max(0, elapsed));
      const p = phase(damage), health = Math.max(1, hp(damage));
      bar.querySelector('.boss-meter i').style.width = `${100 - 100 * damage / total}%`;
      if (+bar.dataset.hp !== health) {
        bar.dataset.hp = health;
        bar.querySelector('.boss-hp').textContent = health + '%';
        bar.querySelector('.boss-meter').setAttribute('aria-valuenow', health);
      }
      const changed = p > lastPhase;
      if (p !== +bar.dataset.phase) {
        bar.dataset.phase = p;
        bar.querySelector('.boss-phase').textContent = `${words().phases[p - 1]} · ${p}/3`;
      }
      // A periodic hit keeps a long uninterrupted row alive between phase changes.
      const strike = Math.floor(elapsed / 15);
      if (animate && (changed || strike > lastStrike)) {
        bar.classList.remove('boss-hit', 'boss-break');
        void bar.offsetWidth;
        bar.classList.add('boss-hit');
        if (changed) {
          bar.querySelector('.boss-flash').textContent = words().breaks[p - 2];
          bar.classList.add('boss-break');
        }
      }
      lastStrike = strike;
      lastPhase = p;
    }
    return { intro: () => panel(false), result: () => panel(true), hud, update };
  }
  window.Boss = { create };
})();
