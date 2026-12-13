// main.js — boot, input routing (mouse + keyboard), animation loop.
// TIDEBOUND: a roguelike deckbuilder. ?seed=N replays a run,
// ?shot=cover|map|reward|boss stages a screenshot scene,
// ?selftest=1 runs headless balance + intent-honesty simulations.
(function () {
  'use strict';
  const TB = window.TB;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const W = 1280, H = 800;

  function fitCanvas() {
    const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
    canvas.style.width = Math.floor(W * scale) + 'px';
    canvas.style.height = Math.floor(H * scale) + 'px';
  }
  window.addEventListener('resize', fitCanvas);
  fitCanvas();

  function params() {
    const q = new URLSearchParams(window.location.search);
    const raw = q.get('seed');
    const parsed = raw === null ? 7 : parseInt(raw, 10);
    return {
      // ?seed=0 is a real seed; negatives wrap into range; junk falls back to 7.
      seed: Number.isFinite(parsed) ? ((parsed % 1000000) + 1000000) % 1000000 : 7,
      shot: q.get('shot'),
      selftest: q.get('selftest'),
    };
  }

  function boot() {
    const p = params();
    if (p.selftest) {
      TB.newRun(p.seed);
      TB.runSelftest();
      TB.newRun(p.seed);
      TB.S.screen = 'title';
    } else if (p.shot) {
      TB.applyShot(p.shot, p.seed);
    } else {
      TB.newRun(p.seed);
      TB.S.screen = 'title';
    }
  }

  function posOf(who) {
    if (who === 'hero') return TB.heroPos;
    return { x: who._x || 900, y: who._y || 415 };
  }

  function aliveEnemies() {
    return TB.S.combat.enemies.map((e, i) => ({ e: e, i: i })).filter(x => x.e.hp > 0);
  }

  // Click / key a hand card: targeted cards ask for a target when several
  // enemies live, everything else plays at once.
  function chooseCard(handIdx) {
    const S = TB.S, C = S.combat;
    if (!C || S.screen !== 'combat') return;
    const inst = C.hand[handIdx];
    if (!inst) return;
    const def = TB.defOf(inst);
    if (def.cost > C.energy) { S.message = 'Not enough Energy for ' + def.name + '!'; TB.sfx('click'); return; }
    if (def.target === 'enemy' && aliveEnemies().length > 1 && S.selected !== handIdx) {
      S.selected = handIdx;
      const alive = aliveEnemies();
      if (!alive.some(x => x.i === S.targetIdx)) S.targetIdx = alive[0].i;
      S.message = '';
      TB.sfx('click');
      return;
    }
    S.message = '';
    TB.playCard(handIdx, S.targetIdx, posOf);
  }

  let lastEndTurnAt = 0;
  function handleAction(action, data) {
    const S = TB.S;
    TB.unlockAudio();
    if (S.overlay && ['close-overlay', 'overlay-card', 'overlay-prev', 'overlay-next'].indexOf(action) < 0) return;
    switch (action) {
      case 'start': S.screen = 'map'; TB.sfx('click'); break;
      case 'node': {
        const node = S.map.byId[data];
        if (node && TB.reachableNodes(S).some(n => n.id === data)) TB.enterNode(node);
        break;
      }
      case 'card': chooseCard(data); break;
      case 'enemy':
        if (S.selected >= 0) { S.targetIdx = data; S.message = ''; TB.playCard(S.selected, data, posOf); }
        else S.targetIdx = data;
        break;
      case 'endturn': {
        // A double-click must not skip a whole extra turn (and its damage).
        const now = performance.now();
        if (now - lastEndTurnAt < 350) break;
        lastEndTurnAt = now;
        S.message = ''; TB.endTurn(posOf); break;
      }
      case 'reward': TB.takeRewardCard(data); break;
      case 'skip': TB.takeRewardCard(-1); break;
      case 'shopcard': S.message = TB.buyShopCard(data) ? '' : 'Not enough gold!'; break;
      case 'shoprelic': S.message = TB.buyShopRelic() ? '' : 'Not enough gold!'; break;
      case 'remove-open': S.overlay = 'remove'; S.overlayPage = 0; break;
      case 'rest-heal': TB.restHeal(); break;
      case 'rest-upgrade': S.overlay = 'upgrade'; S.overlayPage = 0; break;
      case 'event': TB.chooseEvent(data); break;
      case 'leave': S.screen = 'map'; S.message = ''; TB.sfx('click'); break;
      case 'deck': S.overlay = S.overlay === 'deck' ? null : 'deck'; S.overlayPage = 0; break;
      case 'close-overlay': S.overlay = null; break;
      case 'overlay-prev': S.overlayPage = Math.max(0, (S.overlayPage || 0) - 1); break;
      case 'overlay-next': S.overlayPage = (S.overlayPage || 0) + 1; break;
      case 'overlay-card':
        if (S.overlay === 'upgrade') TB.upgradeCardAt(data);
        else if (S.overlay === 'remove') { if (!TB.removeCardAt(data)) S.message = 'Not enough gold!'; }
        break;
      case 'relic': S.message = TB.RELICS[data].name + ' — ' + TB.RELICS[data].text; break;
      case 'newrun': {
        const next = (S.seed * 1103515245 + 12345) % 100000;
        TB.newRun(next);
        TB.S.screen = 'map';
        break;
      }
    }
  }

  function toGameCoords(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) * (W / rect.width),
      y: (ev.clientY - rect.top) * (H / rect.height),
    };
  }

  canvas.addEventListener('click', ev => {
    const p = toGameCoords(ev);
    // topmost hit wins (hits are pushed back-to-front)
    for (let i = TB.hits.length - 1; i >= 0; i--) {
      const h = TB.hits[i];
      if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) {
        handleAction(h.action, h.data);
        return;
      }
    }
    if (TB.S.selected >= 0) TB.S.selected = -1;
  });

  canvas.addEventListener('mousemove', ev => {
    const p = toGameCoords(ev);
    TB.S.hoverCard = -1;
    for (let i = TB.hits.length - 1; i >= 0; i--) {
      const h = TB.hits[i];
      if (h.action === 'card' && p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) {
        TB.S.hoverCard = h.data;
        break;
      }
    }
  });

  document.addEventListener('keydown', ev => {
    if (ev.repeat) return; // holding a key is one press, not a drumroll
    const S = TB.S;
    TB.unlockAudio();
    if (ev.key === 'm' || ev.key === 'M') { S.muted = !S.muted; return; }
    if (ev.key === 'Escape') { S.overlay = null; S.selected = -1; return; }
    if (S.overlay) {
      if ((ev.key === 'd' || ev.key === 'D') && S.overlay === 'deck') S.overlay = null;
      if (ev.key === 'ArrowRight' || ev.key === 'PageDown') S.overlayPage = (S.overlayPage || 0) + 1;
      if (ev.key === 'ArrowLeft' || ev.key === 'PageUp') S.overlayPage = Math.max(0, (S.overlayPage || 0) - 1);
      return;
    }
    if (S.screen === 'title' && (ev.key === 'Enter' || ev.key === ' ')) { handleAction('start'); return; }
    if (S.screen === 'end' && ev.key === 'Enter') { handleAction('newrun'); return; }
    if (ev.key === 'd' || ev.key === 'D') { handleAction('deck'); return; }
    if (S.screen !== 'combat') return;
    if (ev.key >= '1' && ev.key <= '9') { chooseCard(parseInt(ev.key, 10) - 1); return; }
    if (ev.key === 'e' || ev.key === 'E' || ev.key === ' ') { ev.preventDefault(); handleAction('endturn'); return; }
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight' || ev.key === 'Tab') {
      ev.preventDefault();
      const alive = aliveEnemies();
      if (!alive.length) return;
      const cur = alive.findIndex(x => x.i === S.targetIdx);
      const step = ev.key === 'ArrowLeft' ? -1 : 1;
      S.targetIdx = alive[(cur + step + alive.length) % alive.length].i;
      return;
    }
    if (ev.key === 'Enter' && S.selected >= 0) {
      TB.playCard(S.selected, S.targetIdx, posOf);
    }
  });

  let last = 0;
  function frame(time) {
    const S = TB.S;
    const dt = Math.min(0.05, (time - last) / 1000 || 0.016);
    last = time;
    if (!S.frozen) {
      S.floaters = S.floaters.filter(f => (f.t += dt) < 1.15);
      S.particles = S.particles.filter(p => {
        p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt;
        return p.life > 0;
      });
      S.shake = Math.max(0, S.shake - dt * 26);
      if (S.cardAnim) { S.cardAnim.t += dt * 2.6; if (S.cardAnim.t >= 1) S.cardAnim = null; }
      if (S.combat) for (const e of S.combat.enemies) {
        e.flash = Math.max(0, e.flash - dt * 3.2);
        e.lunge = Math.max(0, e.lunge - dt * 2.4);
      }
    }
    TB.hits = [];
    ctx.save();
    if (S.shake > 0) {
      ctx.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake);
    }
    if (S.screen === 'title') TB.drawTitle(ctx, time);
    else if (S.screen === 'map') TB.drawMap(ctx, time);
    else if (S.screen === 'combat') TB.drawCombat(ctx, time);
    else if (S.screen === 'reward') TB.drawReward(ctx, time);
    else if (S.screen === 'shop') TB.drawShop(ctx, time);
    else if (S.screen === 'rest') TB.drawRest(ctx, time);
    else if (S.screen === 'event') TB.drawEvent(ctx, time);
    else if (S.screen === 'end') TB.drawEnd(ctx, time);
    // particles + floaters above everything
    for (const p of S.particles) {
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color; ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const f of S.floaters) {
      ctx.globalAlpha = 1 - f.t / 1.15;
      TB.label(ctx, f.text, f.x, f.y - f.t * 62, f.big ? 40 : 28, f.color, 'center', 900);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    if (S.overlay) TB.drawDeckOverlay(ctx);
    requestAnimationFrame(frame);
  }

  boot();
  window.__TB = TB;
  requestAnimationFrame(frame);
})();
