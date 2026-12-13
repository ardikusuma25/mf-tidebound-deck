// render-screens.js — title, reward draft, shop, rest, mystery event,
// run end, and the deck overlay. Every screen keeps the HUD on top.
(function () {
  'use strict';
  const TB = window.TB;

  function panel(ctx, x, y, w, h) {
    TB.rr(ctx, x, y, w, h, 20);
    ctx.fillStyle = 'rgba(4,18,30,0.92)'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#38c8f0'; ctx.stroke();
  }

  function drawTitle(ctx, time) {
    const S = TB.S;
    TB.drawBackdrop(ctx, time);
    TB.label(ctx, '🏮', 640, 150, 74, '#ffd166', 'center', 900);
    TB.label(ctx, 'TIDEBOUND', 640, 238, 96, '#ffffff', 'center', 900);
    TB.label(ctx, 'THE LANTERN ARCHIPELAGO', 640, 302, 30, '#7fe3ff', 'center', 900);
    TB.label(ctx, 'Climb 15 floating islands. Draft a deck. Kill the Monsoon Leviathan.', 640, 344, 21, '#cfe8f5', 'center', 600);
    const boxes = [
      ['⚔ READ THE INTENT', 'Enemies telegraph exact\ndamage. Plan around it.'],
      ['▲▼ RIDE THE TIDE', 'HIGH / LOW tide alternates\neach turn. Matching cards\nburst with bonus power.'],
      ['🂠 BUILD THE DECK', 'Draft 1 of 3 after fights —\nor SKIP. Thin, upgrade,\ncollect relics.'],
    ];
    boxes.forEach((box, i) => {
      const x = 190 + i * 310;
      panel(ctx, x, 392, 290, 150);
      TB.label(ctx, box[0], x + 145, 430, 21, '#ffd166', 'center', 900);
      box[1].split('\n').forEach((ln, j) => TB.label(ctx, ln, x + 145, 468 + j * 26, 18, '#eaf4fb', 'center', 600));
    });
    TB.drawButton(ctx, 490, 580, 300, 76, '▶  SET SAIL', { size: 32, color: '#b3540e', edge: '#ffd166', action: 'start' });
    TB.label(ctx, 'Mouse or keys 1–9 · E ends turn · D views deck · Seed ' + S.seed + '  (?seed=N to replay)', 640, 700, 17, 'rgba(207,232,245,0.85)', 'center', 600);
  }

  function deckSummary(ctx, x, y) {
    const S = TB.S;
    const counts = { wave: 0, reef: 0, lantern: 0, starter: 0 };
    for (const inst of S.deck) counts[TB.defOf(inst).arch]++;
    TB.label(ctx, 'YOUR DECK — ' + S.deck.length + ' cards', x, y, 20, '#ffd166', 'center', 900);
    TB.label(ctx, '🌊 Wave ' + counts.wave + '   🪸 Reef ' + counts.reef, x, y + 34, 18, '#eaf4fb', 'center', 700);
    TB.label(ctx, '🏮 Lantern ' + counts.lantern + '   🂠 Keeper ' + counts.starter, x, y + 62, 18, '#eaf4fb', 'center', 700);
  }

  function drawReward(ctx, time) {
    const S = TB.S, R = S.reward;
    TB.drawBackdrop(ctx, time);
    TB.drawHud(ctx);
    TB.label(ctx, R.kind === 'elite' ? '💀 ELITE SLAIN!' : '⚔ VICTORY!', 640, 122, 44, '#ffd166', 'center', 900);
    const spoils = 'Spoils: +' + R.gold + ' gold' + (R.relic ? '  ·  Relic: ' + TB.RELICS[R.relic].glyph + ' ' + TB.RELICS[R.relic].name + ' — ' + TB.RELICS[R.relic].text : '');
    let spoilsSize = 20;
    ctx.font = '700 ' + spoilsSize + 'px "Segoe UI", system-ui, sans-serif';
    while (ctx.measureText(spoils).width > 1220 && spoilsSize > 13) {
      spoilsSize -= 1;
      ctx.font = '700 ' + spoilsSize + 'px "Segoe UI", system-ui, sans-serif';
    }
    TB.label(ctx, spoils, 640, 166, spoilsSize, '#eaf4fb', 'center', 700);
    TB.label(ctx, 'Draft 1 card for your deck — or SKIP to keep it lean', 640, 204, 22, '#7fe3ff', 'center', 800);
    R.choices.forEach((id, i) => {
      const x = 250 + i * 280, y = 238;
      TB.drawCard(ctx, x, y, 210, 294, TB.makeCard(id), {});
      TB.hit(x, y, 210, 294, 'reward', i);
    });
    TB.drawButton(ctx, 520, 566, 240, 64, 'SKIP ▸', { size: 26, color: '#26313d', edge: '#9fb7c9', action: 'skip' });
    deckSummary(ctx, 640, 682);
  }

  function drawShop(ctx, time) {
    const S = TB.S, shop = S.shop;
    TB.drawBackdrop(ctx, time);
    TB.drawHud(ctx);
    TB.label(ctx, '🪙 THE DRIFTWOOD MARKET', 640, 118, 40, '#ffd166', 'center', 900);
    TB.label(ctx, 'You have ' + S.gold + ' gold. Thinning your deck is as strong as adding a card.', 640, 160, 19, '#cfe8f5', 'center', 600);
    shop.cards.forEach((item, i) => {
      const x = 130 + i * 245, y = 196;
      TB.drawCard(ctx, x, y, 205, 287, TB.makeCard(item.id), { dim: item.sold });
      if (item.sold) TB.label(ctx, 'SOLD', x + 102, y + 140, 34, '#ffd166', 'center', 900);
      else TB.drawButton(ctx, x + 22, y + 300, 160, 48, '🪙 ' + item.price, {
        size: 22, color: S.gold >= item.price ? '#14608c' : '#26313d', action: 'shopcard', data: i,
      });
    });
    // relic + removal column
    panel(ctx, 905, 196, 300, 287);
    if (shop.relic) {
      const relic = TB.RELICS[shop.relic];
      TB.label(ctx, relic.glyph, 1055, 252, 52, '#ffd166', 'center', 900);
      TB.label(ctx, relic.name, 1055, 302, 24, '#ffffff', 'center', 900);
      TB.wrap(ctx, relic.text, 260, 18, 600).forEach((ln, i) => TB.label(ctx, ln, 1055, 338 + i * 24, 18, '#cfe8f5', 'center', 600));
      if (shop.relicSold) TB.label(ctx, 'SOLD', 1055, 430, 28, '#ffd166', 'center', 900);
      else TB.drawButton(ctx, 975, 408, 160, 48, '🪙 ' + shop.relicPrice, {
        size: 22, color: S.gold >= shop.relicPrice ? '#b3540e' : '#26313d', action: 'shoprelic',
      });
    } else {
      TB.label(ctx, 'No relics left', 1055, 330, 22, '#cfe8f5', 'center', 700);
    }
    TB.drawButton(ctx, 130, 580, 330, 60, '✂ REMOVE A CARD — 🪙 ' + S.removeCost, {
      size: 21, color: S.gold >= S.removeCost ? '#5c2e4a' : '#26313d', edge: '#ff8fa3', action: 'remove-open',
    });
    TB.drawButton(ctx, 820, 580, 330, 60, 'SAIL ON ▸', { size: 24, color: '#b3540e', edge: '#ffd166', action: 'leave' });
    deckSummary(ctx, 640, 700);
  }

  function drawRest(ctx, time) {
    const S = TB.S;
    TB.drawBackdrop(ctx, time);
    TB.drawHud(ctx);
    TB.label(ctx, '🔥 LANTERN REST', 640, 140, 46, '#ffd166', 'center', 900);
    TB.label(ctx, 'A quiet island. The lanterns hum. Choose one:', 640, 190, 21, '#cfe8f5', 'center', 600);
    if (S.rest && S.rest.done) {
      panel(ctx, 340, 270, 600, 150);
      TB.wrap(ctx, S.rest.text, 540, 24, 700).forEach((ln, i) => TB.label(ctx, ln, 640, 330 + i * 32, 24, '#eaf4fb', 'center', 700));
      TB.drawButton(ctx, 490, 470, 300, 68, 'SAIL ON ▸', { size: 26, color: '#b3540e', edge: '#ffd166', action: 'leave' });
    } else {
      const healAmt = TB.restHealAmount();
      panel(ctx, 215, 260, 390, 240);
      TB.label(ctx, '🛌 REST', 410, 318, 32, '#ffffff', 'center', 900);
      TB.label(ctx, 'Heal ' + healAmt + ' HP', 410, 368, 26, '#3fe0a0', 'center', 900);
      TB.label(ctx, '(' + S.hp + ' / ' + S.maxhp + ' HP now)', 410, 406, 18, '#cfe8f5', 'center', 600);
      TB.hit(215, 260, 390, 240, 'rest-heal');
      panel(ctx, 675, 260, 390, 240);
      TB.label(ctx, '⬆ UPGRADE', 870, 318, 32, '#ffffff', 'center', 900);
      TB.label(ctx, 'Upgrade 1 card (+)', 870, 368, 26, '#ffd166', 'center', 900);
      TB.label(ctx, 'Bigger numbers, same cost', 870, 406, 18, '#cfe8f5', 'center', 600);
      TB.hit(675, 260, 390, 240, 'rest-upgrade');
    }
    deckSummary(ctx, 640, 640);
  }

  function drawEvent(ctx, time) {
    const S = TB.S, ev = S.event;
    TB.drawBackdrop(ctx, time);
    TB.drawHud(ctx);
    TB.label(ctx, '? MYSTERY', 640, 130, 30, '#7fd4c1', 'center', 900);
    TB.label(ctx, ev.def.title, 640, 182, 44, '#ffffff', 'center', 900);
    TB.wrap(ctx, ev.def.body, 820, 22, 600).forEach((ln, i) => TB.label(ctx, ln, 640, 238 + i * 30, 22, '#cfe8f5', 'center', 600));
    if (ev.outcome) {
      panel(ctx, 290, 330, 700, 140);
      TB.wrap(ctx, ev.outcome, 640, 24, 700).forEach((ln, i) => TB.label(ctx, ln, 640, 388 + i * 32, 24, '#ffd166', 'center', 700));
      TB.drawButton(ctx, 490, 520, 300, 68, 'SAIL ON ▸', { size: 26, color: '#b3540e', edge: '#ffd166', action: 'leave' });
    } else {
      ev.def.choices.forEach((choice, i) => {
        const y = 340 + i * 92;
        const can = choice.can(S);
        TB.drawButton(ctx, 390, y, 500, 72, choice.label, {
          size: 24, color: can ? '#0d4034' : '#26313d', edge: can ? '#3fe0a0' : '#5a6a7a',
          action: can ? 'event' : null, data: i,
        });
      });
    }
  }

  function drawEnd(ctx, time) {
    const S = TB.S, won = S.result && S.result.won;
    TB.drawBackdrop(ctx, time);
    TB.label(ctx, won ? '🌅 DAWN BREAKS' : '🌊 THE TIDE TAKES YOU', 640, 170, 62, won ? '#ffd166' : '#7fe3ff', 'center', 900);
    TB.label(ctx, won
      ? 'The Monsoon Leviathan is dead. Every lantern in the archipelago burns again.'
      : 'Your lantern sinks beneath the waves on island ' + S.floor + ' of 15.', 640, 232, 21, '#cfe8f5', 'center', 600);
    panel(ctx, 390, 290, 500, 270);
    const rows = [
      ['Islands reached', S.floor + ' / 15'],
      ['Enemies slain', S.stats.kills],
      ['Elites slain', S.stats.elites],
      ['Cards played', S.stats.cardsPlayed],
      ['Turns fought', S.stats.turns],
      ['Deck size', S.deck.length + ' cards'],
      ['Relics held', S.relics.length],
      ['Gold earned', S.stats.goldEarned],
    ];
    rows.forEach((row, i) => {
      TB.label(ctx, row[0], 440, 330 + i * 28, 20, '#cfe8f5', 'left', 600);
      TB.label(ctx, String(row[1]), 840, 330 + i * 28, 20, '#ffffff', 'right', 900);
    });
    TB.drawButton(ctx, 490, 610, 300, 72, '↻ NEW RUN', { size: 28, color: '#b3540e', edge: '#ffd166', action: 'newrun' });
    TB.label(ctx, 'Seed ' + S.seed + ' — add ?seed=N to the URL to replay an exact run', 640, 724, 16, 'rgba(207,232,245,0.8)', 'center', 600);
  }

  // Deck overlay: view all cards, or pick one to upgrade / remove.
  function drawDeckOverlay(ctx) {
    const S = TB.S;
    ctx.fillStyle = 'rgba(2,10,18,0.9)';
    ctx.fillRect(0, 0, 1280, 800);
    const titles = { deck: 'YOUR DECK', upgrade: 'CHOOSE A CARD TO UPGRADE', remove: 'CHOOSE A CARD TO REMOVE' };
    TB.label(ctx, titles[S.overlay] + ' — ' + S.deck.length + ' cards', 640, 52, 32, '#ffd166', 'center', 900);
    const sorted = S.deck.map((inst, i) => ({ inst: inst, i: i }))
      .sort((a, b) => TB.defOf(a.inst).cost - TB.defOf(b.inst).cost || TB.displayName(a.inst).localeCompare(TB.displayName(b.inst)));
    const cols = 8, cw = 142, ch = 198, perPage = 24;
    const pages = Math.max(1, Math.ceil(sorted.length / perPage));
    const page = Math.min(Math.max(0, S.overlayPage || 0), pages - 1);
    sorted.slice(page * perPage, page * perPage + perPage).forEach((entry, n) => {
      const x = 78 + (n % cols) * (cw + 6);
      const y = 92 + Math.floor(n / cols) * (ch + 14);
      const unusable = S.overlay === 'upgrade' && entry.inst.up;
      TB.drawCard(ctx, x, y, cw, ch, entry.inst, { dim: unusable });
      if (S.overlay !== 'deck' && !unusable) TB.hit(x, y, cw, ch, 'overlay-card', entry.i);
    });
    if (pages > 1) {
      TB.drawButton(ctx, 430, 728, 130, 48, '◀ PREV', {
        size: 18, color: page > 0 ? '#14608c' : '#26313d', action: page > 0 ? 'overlay-prev' : null,
      });
      TB.label(ctx, 'Page ' + (page + 1) + ' / ' + pages, 640, 753, 18, '#cfe8f5', 'center', 800);
      TB.drawButton(ctx, 720, 728, 130, 48, 'NEXT ▶', {
        size: 18, color: page < pages - 1 ? '#14608c' : '#26313d', action: page < pages - 1 ? 'overlay-next' : null,
      });
    }
    TB.drawButton(ctx, 1090, 24, 150, 52, '✕ CLOSE', { size: 20, action: 'close-overlay' });
  }

  TB.drawTitle = drawTitle;
  TB.drawReward = drawReward;
  TB.drawShop = drawShop;
  TB.drawRest = drawRest;
  TB.drawEvent = drawEvent;
  TB.drawEnd = drawEnd;
  TB.drawDeckOverlay = drawDeckOverlay;
})();
