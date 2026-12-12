// Exercise the real workout engine and local saves. Fast-forward only the timed challenge.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { serve } from './serve.mjs';

const server = await serve();
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({
    viewport: { width: 360, height: 640 }, serviceWorkers: 'block', reducedMotion: 'reduce', locale: 'en-US',
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.setDefaultTimeout(5000);
  await page.addInitScript(() => localStorage.setItem('gym-coach.muted', '1'));
  await page.clock.install({ time: new Date(2026, 5, 1, 10) });
  const act = (name) => page.locator(`#player [data-act="${name}"]`).click();
  const hp = () => page.locator('.boss-hud').evaluate((e) => Number(e.dataset.hp));
  const xp = () => page.evaluate(() => Number(localStorage.getItem('gym-coach.xp')));
  const start = async (id) => {
    await page.goto(`${server.url}#/play/${id}`);
    await page.locator('.boss-intro').waitFor();
    await act('start');
    assert.equal(await hp(), 100);
    await act('skip'); // preparation
  };

  // A single ten-minute row is a battle in its own right. Damage from unfinished work is provisional.
  await start('ct-remo');
  await page.clock.fastForward(300_000);
  assert.ok(Math.abs(await hp() - 50) <= 1, 'halfway through timed work');
  assert.equal(await page.locator('.boss-hud').getAttribute('data-phase'), '2');
  await act('pause');
  const paused = await hp();
  await page.clock.fastForward(60_000);
  assert.equal(await hp(), paused, 'pause freezes the battle');
  await act('pause');
  await page.clock.runFor(4000);
  await page.clock.fastForward(250_000);
  assert.ok(await hp() < 12, 'final stretch');
  assert.equal(await page.locator('.boss-hud').getAttribute('data-phase'), '3');
  await act('skip');
  await page.locator('.boss-result[data-won="false"]').waitFor();
  assert.equal(await page.locator('.bonus-round').count(), 0);
  assert.equal(await xp(), 0, 'skipped work earns no XP');

  // Credit each distinct set once even if replayed, then recover the battle from a real reload.
  await start('ct-fuerza');
  await act('done');
  const firstHit = await hp();
  assert.ok(firstHit > 0 && firstHit < 100);
  await act('prev');
  await act('done');
  assert.equal(await hp(), firstHit, 'repeating the same set cannot deal damage twice');
  await page.reload();
  await page.locator('#player [data-resume]').click();
  assert.equal(await hp(), firstHit, 'resuming preserves damage');
  const phases = await page.evaluate(() => {
    const seen = new Set();
    for (let i = 0; i < 100; i++) {
      const hud = document.querySelector('.boss-hud');
      if (!hud) break;
      seen.add(hud.dataset.phase);
      const button = document.querySelector('#player [data-act=done], #player .kind-rest ~ .p-controls [data-act=skip]');
      if (!button) throw new Error('Expected reps or rest');
      button.click();
    }
    return [...seen];
  });
  assert.deepEqual(phases, ['1', '2', '3']);
  await page.locator('.boss-result[data-won="true"]').waitFor();
  const reward = Number(await page.locator('.mission-reward').getAttribute('data-xp'));
  const session = await page.evaluate(() => JSON.parse(localStorage.getItem('gym-coach.log'))[0]);
  assert.equal(session.steps, session.total);
  assert.equal(reward, session.total * 5 + 10, 'one reward per set and one completion bonus');
  assert.ok(reward >= 50, 'strength session unlocks the first mask');
  assert.equal(await xp(), reward, 'reward matches persisted XP');
  await page.locator('.bonus-round').click();
  await page.locator('#player [data-act=start]').waitFor();
  assert.match(page.url(), /#\/play\/ct-(calma|despertar)$/);
  await act('exit');
  await page.locator('.missions').waitFor();
  assert.equal(await xp(), reward, 'opening a bonus keeps the victory without awarding it again');
  const routes = await page.locator('.missions .mission').evaluateAll((links) => links.map((a) => a.hash));
  assert.equal(new Set(routes).size, 3, 'three distinct daily missions');
  assert.ok(routes.every((hash) => hash.startsWith('#/play/')));
  await page.locator('.mission-masks summary').click();
  assert.ok(await page.locator('button[data-mask="3"]').isDisabled(), 'top mask is still locked');
  await page.locator('button[data-mask="1"]').click();
  await page.reload();
  await page.locator('html[data-mask="1"] .missions').waitFor();
  assert.ok(await page.evaluate(() => Missions.shareMascot('champ').includes('fill="#55e4eb"')), 'share card wears Glacier');
  assert.equal(await xp(), reward, 'reload does not credit logged sessions twice');

  // Follow the full workout from the daily list. Let timed sets elapse and confirm each reps set.
  const mission = page.locator('.mission[data-mission="codigo-titan"]');
  await mission.click();
  await act('start');
  for (let i = 0; i < 100; i++) {
    if (await page.locator('.kind-done').count()) break;
    if (await page.locator('#player [data-act=done]').count()) await act('done');
    else await page.clock.fastForward(15 * 60_000);
  }
  await page.locator('.boss-result[data-won="true"]').waitFor();
  await page.locator('.p-controls [data-act=exit]').click();
  await page.locator('.mission.cleared[data-mission="codigo-titan"]').waitFor();
  assert.deepEqual(errors, []);
  console.log('Game checks passed (timed boss, replay, resume, phases, XP, bonus, missions and mask).');
} finally {
  await browser.close();
  await server.close();
}
