// combat-engine.js — turn-based card combat.
// Draw 5, 3 Energy, Block resets each turn, hand cap 10. Enemy intents are
// telegraphed with exact numbers and locked at End Turn, so what the badge
// shows is always what lands. Statuses: Soaked (+50% damage taken), Weak
// (-25% damage dealt), Ember (burn each turn), Coral (thorns), Strength,
// Exposed (+50% damage taken, on the keeper).
(function () {
  'use strict';
  const TB = window.TB;
  TB.honesty = { checked: 0, mismatches: 0 };

  function floater(x, y, text, color, big) {
    if (TB.S.frozen) return;
    TB.S.floaters.push({ x: x, y: y, text: text, color: color || '#fff', big: !!big, t: 0 });
  }
  function burst(x, y, color, n) {
    if (TB.S.frozen) return;
    for (let i = 0; i < (n || 14); i++) {
      TB.S.particles.push({
        x: x, y: y, vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 220 - 30,
        life: 0.5 + Math.random() * 0.5, color: color, r: 2 + Math.random() * 4,
      });
    }
  }

  function pickEncounter(kind, floor, rng) {
    if (kind === 'boss') return ['monsoon-leviathan'];
    if (kind === 'elite') return [rng.pick(TB.ELITE_ENEMY_IDS)];
    const early = ['brine-imp', 'gale-harpy', 'lantern-moth', 'storm-wraith'];
    const pool = floor <= 2 ? early : TB.NORMAL_ENEMY_IDS;
    const count = floor <= 1 ? 1
      : floor <= 3 ? rng.weighted([[1, 45], [2, 55]])
      : rng.weighted([[1, 30], [2, 55], [3, 15]]);
    const ids = [];
    for (let i = 0; i < count; i++) ids.push(rng.pick(pool));
    return ids;
  }

  function startCombat(kind, forcedIds) {
    const S = TB.S;
    const ids = forcedIds || pickEncounter(kind, S.floor, S.rng);
    const enemies = ids.map(id => TB.makeEnemy(id, S.floor, S.rng));
    const drawPile = S.deck.slice();
    // Innate cards start in hand; the rest is shuffled.
    const innate = drawPile.filter(c => TB.defOf(c).kw.indexOf('innate') >= 0);
    const rest = drawPile.filter(c => TB.defOf(c).kw.indexOf('innate') < 0);
    S.rng.shuffle(rest);
    S.combat = {
      kind: kind, turn: 0, tide: 'high',
      enemies: enemies,
      player: { block: 0, str: TB.hasRelic('captain-knot') ? 1 : 0, weak: 0, exposed: 0, coral: TB.hasRelic('coral-heart') ? 4 : 0 },
      energy: 3, maxEnergy: 3,
      drawPile: rest, hand: innate, discard: [], exhaustPile: [],
      powers: [], over: false,
    };
    if (TB.hasRelic('ember-locket')) for (const e of enemies) e.ember += 3;
    S.screen = 'combat';
    S.selected = -1;
    startPlayerTurn(true);
  }

  function drawCards(n) {
    const C = TB.S.combat;
    for (let i = 0; i < n; i++) {
      if (C.hand.length >= 10) return;               // hand cap 10
      if (C.drawPile.length === 0) {
        if (C.discard.length === 0) return;
        C.drawPile = TB.S.rng.shuffle(C.discard.splice(0));
      }
      C.hand.push(C.drawPile.pop());
    }
    TB.sfx('draw');
  }

  function startPlayerTurn(first) {
    const S = TB.S, C = S.combat;
    C.enemies = C.enemies.filter(e => e.hp > 0); // corpses leave the field
    C.turn++;
    S.stats.turns++;
    C.tide = TB.tideOfTurn(C.turn);
    // Block resets each turn (Reef Anchor keeps half).
    C.player.block = TB.hasRelic('reef-anchor') ? Math.floor(C.player.block / 2) : 0;
    C.energy = C.maxEnergy;
    if (first && TB.hasRelic('brass-lantern')) C.energy += 1;
    if (C.turn % 3 === 0 && TB.hasRelic('moon-shell')) C.energy += 1;
    let draw = 5;
    if (first && TB.hasRelic('storm-bottle')) draw += 2;
    for (const p of C.powers) {
      if (p.pow.energyPerTurn) C.energy += p.pow.energyPerTurn;
      if (p.pow.blockPerTurn) C.player.block += p.pow.blockPerTurn;
      if (p.pow.drawPerTurn) draw += p.pow.drawPerTurn;
      if (p.pow.coralPerTurn) C.player.coral += p.pow.coralPerTurn;
      if (p.pow.strPerTurn) C.player.str += p.pow.strPerTurn;
    }
    drawCards(first ? draw - C.hand.length : draw);
    for (const e of C.enemies) if (e.hp > 0) TB.chooseIntent(e, S);
    S.selected = -1;
    TB.sfx('tide');
  }

  // Damage an enemy; returns HP actually lost. Soaked amplifies, Block eats.
  function damageEnemy(e, amount, at) {
    if (e.hp <= 0) return 0;
    let dmg = amount;
    if (e.soaked > 0) dmg = Math.floor(dmg * 1.5);
    const blocked = Math.min(e.block, dmg);
    e.block -= blocked;
    const lost = Math.min(e.hp, dmg - blocked);
    e.hp -= lost;
    e.flash = 1;
    if (at) {
      floater(at.x, at.y - 90, blocked && !lost ? 'BLOCKED' : '-' + lost, lost >= 16 ? '#ffd166' : '#ffffff', lost >= 16);
      burst(at.x, at.y - 40, e.color, lost >= 16 ? 26 : 12);
    }
    if (lost >= 16) TB.S.shake = Math.max(TB.S.shake, 7);
    if (e.hp <= 0) TB.S.stats.kills++;
    if (e.boss && e.phase === 1 && e.hp > 0 && e.hp <= e.maxhp / 2) {
      e.phase = 2; e.str += 3;
      S_message('The Monsoon Leviathan PHASE 2 — the storm deepens!');
      TB.sfx('bigHit');
    }
    return lost;
  }

  function S_message(text) { TB.S.message = text; }

  // Damage the keeper. Coral thorns answer the attacker.
  function damagePlayer(amount, attacker, at) {
    const S = TB.S, C = S.combat;
    const blocked = Math.min(C.player.block, amount);
    C.player.block -= blocked;
    const lost = amount - blocked;
    S.hp -= lost;
    if (at) floater(at.x, at.y - 110, lost > 0 ? '-' + lost : 'BLOCKED', lost >= 14 ? '#ff6b6b' : '#ffffff', lost >= 14);
    if (lost >= 14) S.shake = Math.max(S.shake, 9);
    if (lost > 0) TB.sfx('hurt');
    if (attacker && C.player.coral > 0 && attacker.hp > 0) {
      damageEnemy(attacker, C.player.coral, null);
    }
    return lost;
  }

  function applyFx(fx, target, at) {
    const S = TB.S, C = S.combat;
    const targets = target === 'all' ? C.enemies.filter(e => e.hp > 0) : (target ? [target] : []);
    if (fx.doubleBlock) C.player.block *= 2;
    if (fx.block) { C.player.block += fx.block; TB.sfx('block'); }
    if (fx.coral) C.player.coral += fx.coral;
    if (fx.str) C.player.str += fx.str;
    if (fx.heal) TB.heal(fx.heal);
    if (fx.energy) C.energy += fx.energy;
    // Damage first, then the statuses this card applies: the printed number
    // is what lands, and a fresh Soaked boosts the NEXT hit, not its own.
    for (const e of targets) {
      if (fx.dmg) {
        const hits = fx.hits || 1;
        for (let h = 0; h < hits; h++) {
          let dmg = fx.dmg + C.player.str;
          if (C.player.weak > 0) dmg = Math.floor(dmg * 0.75);
          damageEnemy(e, dmg, at ? at(e) : null);
        }
        TB.sfx(fx.dmg * hits >= 16 ? 'bigHit' : 'hit');
      }
    }
    for (const e of targets) {
      if (fx.soaked) e.soaked += fx.soaked;
      if (fx.weak) e.weak += fx.weak;
      if (fx.ember) e.ember += fx.ember;
    }
    if (fx.soakedAll) for (const e of C.enemies) if (e.hp > 0) e.soaked += fx.soakedAll;
    if (fx.emberAll) for (const e of C.enemies) if (e.hp > 0) e.ember += fx.emberAll;
    if (fx.weakAll) for (const e of C.enemies) if (e.hp > 0) e.weak += fx.weakAll;
    if (fx.drawIfSoaked && target && target !== 'all' && target.soaked > 0) drawCards(fx.drawIfSoaked);
    if (fx.draw) drawCards(fx.draw);
    if (fx.pow) C.powers.push({ pow: fx.pow });
  }

  // Play hand[handIdx] at enemies[targetIdx] (ignored for self/all cards).
  function playCard(handIdx, targetIdx, at) {
    const S = TB.S, C = S.combat;
    if (!C || C.over) return false;
    const inst = C.hand[handIdx];
    if (!inst) return false;
    const def = TB.defOf(inst);
    if (def.cost > C.energy) { S_message('Not enough Energy!'); return false; }
    let target = null;
    if (def.target === 'enemy') {
      target = C.enemies[targetIdx];
      if (!target || target.hp <= 0) target = C.enemies.find(e => e.hp > 0);
      if (!target) return false;
    } else if (def.target === 'all') target = 'all';
    C.energy -= def.cost;
    C.hand.splice(handIdx, 1);
    S.stats.cardsPlayed++;
    S.cardAnim = { inst: inst, t: 0 };
    TB.sfx('card');
    applyFx(TB.effectiveFx(inst, S), target, at);
    if (def.type === 'power') { /* powers stay in play, not discarded */ }
    else if (def.kw.indexOf('exhaust') >= 0) C.exhaustPile.push(inst);
    else C.discard.push(inst);
    S.selected = -1;
    checkCombatEnd();
    return true;
  }

  function checkCombatEnd() {
    const S = TB.S, C = S.combat;
    if (!C || C.over) return;
    if (S.hp <= 0) { C.over = true; TB.endRun(false); return; }
    if (C.enemies.every(e => e.hp <= 0)) {
      C.over = true;
      if (C.kind === 'elite') S.stats.elites++;
      TB.onCombatWin(C.kind);
    }
  }

  // End Turn: lock every intent number, discard non-Retain hand, enemies act
  // exactly as telegraphed, statuses tick, then a fresh player turn.
  function endTurn(at) {
    const S = TB.S, C = S.combat;
    if (!C || C.over) return;
    for (const e of C.enemies) {
      if (e.hp > 0 && e.intent && e.intent.k === 'attack') {
        e.intent.lockedDmg = TB.intentDamage(e, S);
      }
    }
    // Keeper Weak/Exposed tick NOW: they were live for this player turn and
    // for the intent numbers just locked. A debuff landing in the enemy
    // phase below therefore stays live for the whole next turn.
    if (C.player.weak > 0) C.player.weak--;
    if (C.player.exposed > 0) C.player.exposed--;
    // Ember burns before enemies move.
    for (const e of C.enemies) {
      if (e.hp > 0 && e.ember > 0) {
        damageEnemy(e, e.ember, at ? at(e) : null);
        e.ember = Math.max(0, e.ember - 1);
      }
    }
    checkCombatEnd();
    if (C.over) return;
    C.hand = C.hand.filter(inst => {
      if (TB.defOf(inst).kw.indexOf('retain') >= 0) return true;
      C.discard.push(inst);
      return false;
    });
    // Snapshot: a summoned enemy must not act in the phase it arrives.
    for (const e of C.enemies.slice()) {
      if (e.hp <= 0 || S.hp <= 0) continue;
      e.block = 0;                       // last turn's guard expires
      const it = e.intent;
      if (!it) continue;
      e.lunge = 1;
      if (it.k === 'attack') {
        const hits = it.hits || 1;
        for (let h = 0; h < hits; h++) {
          const shown = it.lockedDmg !== undefined ? it.lockedDmg : TB.intentDamage(e, S);
          damagePlayer(shown, e, at ? at('hero') : null);
          TB.honesty.checked++;
          if (shown !== it.lockedDmg) TB.honesty.mismatches++;
          if (e.hp <= 0) break;          // Coral thorns may end it mid-swing
        }
        TB.sfx('hit');
      } else if (it.k === 'defend') e.block += it.block;
      else if (it.k === 'buff') e.str += it.str;
      else if (it.k === 'debuff') {
        if (it.weak) C.player.weak += it.weak;
        if (it.exposed) C.player.exposed += it.exposed;
      } else if (it.k === 'summon') {
        const imp = TB.makeEnemy('brine-imp', S.floor, S.rng);
        TB.chooseIntent(imp, S);
        C.enemies.push(imp);
        S_message(e.name + ' summons a Brine Imp!');
      }
      // charge: nothing lands this turn — the big hit is telegraphed next.
    }
    for (const e of C.enemies) {
      if (e.soaked > 0) e.soaked--;
      if (e.weak > 0) e.weak--;
    }
    checkCombatEnd();
    if (!C.over) startPlayerTurn(false);
  }

  // Greedy bot for the headless self-test: block when the telegraphed total
  // is scary, otherwise spend Energy on the biggest damage, focus fire.
  function botTurn() {
    const S = TB.S, C = S.combat;
    let guard = 0;
    while (guard++ < 20 && !C.over && S.screen === 'combat') {
      const incoming = C.enemies.filter(e => e.hp > 0)
        .reduce((sum, e) => sum + TB.intentDamage(e, S) * ((e.intent && e.intent.hits) || 1), 0);
      let best = -1, bestScore = -1;
      C.hand.forEach((inst, i) => {
        const def = TB.defOf(inst);
        if (def.cost > C.energy) return;
        const fx = TB.effectiveFx(inst, S);
        let score = (fx.dmg || 0) * (fx.hits || 1) * (def.target === 'all' ? 1.6 : 1)
          + (fx.ember || 0) * 1.5 + (fx.soaked || 0) * 2 + (fx.draw || 0) * 3 + (fx.energy || 0) * 6
          + (fx.pow ? 9 : 0) - def.cost;
        if (incoming - C.player.block > 8) score += (fx.block || 0) * 1.4 + (fx.coral || 0) * 2;
        else score += (fx.block || 0) * 0.4;
        if (score > bestScore) { bestScore = score; best = i; }
      });
      if (best < 0 || bestScore <= 0) break;
      const target = C.enemies.filter(e => e.hp > 0).sort((a, b) => a.hp - b.hp)[0];
      if (!playCard(best, C.enemies.indexOf(target))) break;
    }
    if (!C.over && S.screen === 'combat') endTurn();
  }

  // ?selftest=1 — simulated combats + intent-honesty audit for the Tester.
  function runSelftest() {
    const results = { honesty: null, fights: {}, boss: null, cards: Object.keys(TB.CARDS).length, pool: TB.CARD_POOL.length };
    TB.honesty = { checked: 0, mismatches: 0 };
    function simulate(kind, floor, deckIds, relicIds, trials, seedBase) {
      let wins = 0, hpLeft = 0, turns = 0;
      for (let i = 0; i < trials; i++) {
        TB.newRun(seedBase + i);
        const S = TB.S;
        S.floor = floor;
        S.deck = deckIds.map(id => TB.makeCard(id));
        for (const r of relicIds) TB.gainRelic(r);
        S.screen = 'map';
        startCombat(kind);
        let guard = 0;
        while (S.screen === 'combat' && guard++ < 60) botTurn();
        if (S.screen !== 'end' || (S.result && S.result.won)) { wins++; hpLeft += Math.max(0, S.hp); }
        turns += S.stats.turns;
      }
      return { trials: trials, wins: wins, winRate: +(wins / trials).toFixed(3),
               avgHpLeft: +(hpLeft / trials).toFixed(1), avgTurns: +(turns / trials).toFixed(1) };
    }
    const builtDeck = TB.STARTER_DECK.concat(['crest-slash', 'coral-wall', 'kindle', 'maelstrom', 'living-reef', 'flare-burst', 'storm-lantern', 'beacon-flare', 'bulwark', 'tsunami']);
    results.fights.floor1_starter = simulate('fight', 1, TB.STARTER_DECK, [], 60, 1000);
    results.fights.floor7_built = simulate('fight', 7, builtDeck, ['brass-lantern', 'coral-heart'], 60, 2000);
    results.fights.elite_built = simulate('elite', 8, builtDeck, ['brass-lantern', 'coral-heart', 'tide-compass'], 60, 3000);
    results.boss = simulate('boss', 15, builtDeck, ['brass-lantern', 'coral-heart', 'tide-compass', 'whale-rib'], 60, 4000);
    results.honesty = { checked: TB.honesty.checked, mismatches: TB.honesty.mismatches };
    window.__selftest = results;
    console.log('[TIDEBOUND selftest]', JSON.stringify(results, null, 2));
    return results;
  }

  TB.startCombat = startCombat;
  TB.drawCards = drawCards;
  TB.playCard = playCard;
  TB.endTurn = endTurn;
  TB.damageEnemy = damageEnemy;
  TB.damagePlayer = damagePlayer;
  TB.botTurn = botTurn;
  TB.runSelftest = runSelftest;
  TB.floater = floater;
  TB.burst = burst;
})();
