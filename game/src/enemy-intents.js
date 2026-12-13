// enemy-intents.js — enemy roster and their telegraphed intent patterns.
// An intent is chosen before the player's turn and resolves EXACTLY as
// shown: attack damage is computed live from Strength/Weak/Exposed, then
// locked at End Turn, so the badge number is always the number that lands.
(function () {
  'use strict';
  const TB = window.TB;

  // moves: {k:'attack',dmg,hits} {k:'defend',block} {k:'buff',str}
  //        {k:'debuff',weak,exposed} {k:'charge'} then a huge attack
  //        {k:'summon'} adds a Brine Imp (max 3 enemies)
  const ENEMIES = {
    'brine-imp': { name: 'Brine Imp', shape: 'imp', hp: 26, color: '#7fd4c1', moves: [
      { k: 'attack', dmg: 6 }, { k: 'attack', dmg: 4, hits: 2 }, { k: 'debuff', weak: 1 }] },
    'storm-wraith': { name: 'Storm Wraith', shape: 'wraith', hp: 42, color: '#b8a7ff', moves: [
      { k: 'attack', dmg: 8 }, { k: 'debuff', exposed: 1 }, { k: 'attack', dmg: 5, hits: 2 }, { k: 'buff', str: 2 }] },
    'reef-golem': { name: 'Reef Golem', shape: 'golem', hp: 62, color: '#5ec98a', moves: [
      { k: 'defend', block: 12 }, { k: 'attack', dmg: 11 }, { k: 'charge' }, { k: 'attack', dmg: 20, charged: true }] },
    'gale-harpy': { name: 'Gale Harpy', shape: 'harpy', hp: 36, color: '#ffd166', moves: [
      { k: 'attack', dmg: 4, hits: 2 }, { k: 'attack', dmg: 9 }, { k: 'debuff', weak: 1 }] },
    'kelp-serpent': { name: 'Kelp Serpent', shape: 'serpent', hp: 52, color: '#3fae6a', moves: [
      { k: 'attack', dmg: 8 }, { k: 'buff', str: 2 }, { k: 'attack', dmg: 7, hits: 2 }] },
    'drowned-bell': { name: 'Drowned Bell', shape: 'bell', hp: 56, color: '#c9a86a', moves: [
      { k: 'debuff', exposed: 1, weak: 1 }, { k: 'attack', dmg: 12 }, { k: 'defend', block: 14 }] },
    'shard-crab': { name: 'Shard Crab', shape: 'crab', hp: 48, color: '#ff8fa3', moves: [
      { k: 'defend', block: 10 }, { k: 'attack', dmg: 9 }, { k: 'attack', dmg: 5, hits: 3 }] },
    'fog-revenant': { name: 'Fog Revenant', shape: 'revenant', hp: 58, color: '#9fb7c9', moves: [
      { k: 'attack', dmg: 13 }, { k: 'debuff', weak: 2 }, { k: 'attack', dmg: 8, hits: 2 }, { k: 'buff', str: 2 }] },
    'lantern-moth': { name: 'Lantern Moth', shape: 'moth', hp: 34, color: '#ffb35c', moves: [
      { k: 'buff', str: 2 }, { k: 'attack', dmg: 7, hits: 2 }, { k: 'attack', dmg: 11 }] },
    // Elites: mini-bosses that guard relics.
    'tempest-knight': { name: 'Tempest Knight', shape: 'knight', hp: 105, elite: true, color: '#8fd0ff', moves: [
      { k: 'attack', dmg: 12 }, { k: 'defend', block: 16 }, { k: 'attack', dmg: 7, hits: 3 }, { k: 'buff', str: 2 }, { k: 'charge' }, { k: 'attack', dmg: 24, charged: true }] },
    'abyssal-choir': { name: 'Abyssal Choir', shape: 'choir', hp: 95, elite: true, color: '#d98cff', moves: [
      { k: 'summon' }, { k: 'debuff', exposed: 1, weak: 1 }, { k: 'attack', dmg: 10, hits: 2 }, { k: 'buff', str: 3 }] },
    // Boss: two phases. Phase 2 (below half HP) hits harder and summons.
    'monsoon-leviathan': { name: 'Monsoon Leviathan', shape: 'leviathan', hp: 205, boss: true, color: '#4dd8ff', moves: [
      { k: 'attack', dmg: 14 }, { k: 'debuff', exposed: 1 }, { k: 'attack', dmg: 8, hits: 2 }, { k: 'charge' }, { k: 'attack', dmg: 28, charged: true }, { k: 'defend', block: 20 }] },
  };

  const NORMAL_IDS = Object.keys(ENEMIES).filter(id => !ENEMIES[id].elite && !ENEMIES[id].boss);
  const ELITE_IDS = Object.keys(ENEMIES).filter(id => ENEMIES[id].elite);

  function makeEnemy(id, floor, rng) {
    const d = ENEMIES[id];
    // Boss and elites scale gently; normal storm creatures scale by floor.
    const scale = d.boss ? 1.08 : d.elite ? 1 + floor * 0.022 : 1 + floor * 0.032;
    const hp = Math.round(d.hp * scale * (0.92 + rng() * 0.16));
    return {
      id: id, name: d.name, shape: d.shape, color: d.color,
      elite: !!d.elite, boss: !!d.boss,
      hp: hp, maxhp: hp, block: 0,
      str: 0, soaked: 0, weak: 0, ember: 0,
      dmgBonus: d.boss ? 2 : Math.floor(floor / 6),
      moveIdx: rng.int(0, d.moves.length - 1),
      phase: 1, intent: null, flash: 0, lunge: 0,
    };
  }

  // Choose this enemy's intent for the coming enemy phase.
  function chooseIntent(e, state) {
    const d = ENEMIES[e.id];
    let move = d.moves[e.moveIdx % d.moves.length];
    e.moveIdx++;
    // Boss phase 2 swaps in a summon + heavier pattern.
    if (e.boss && e.phase === 2 && e.moveIdx % 4 === 0) move = { k: 'summon' };
    if (move.k === 'summon' && state.combat.enemies.filter(x => x.hp > 0).length >= 3) {
      move = { k: 'attack', dmg: 12 };
    }
    e.intent = Object.assign({}, move);
    return e.intent;
  }

  // Live attack damage per hit: Strength adds, Weak cuts 25%, Exposed +50%.
  // The badge shows this; End Turn locks it; resolution deals the lock.
  function intentDamage(e, state) {
    if (!e.intent || e.intent.k !== 'attack') return 0;
    let dmg = e.intent.dmg + e.dmgBonus + e.str;
    if (e.weak > 0) dmg = Math.floor(dmg * 0.75);
    if (state.combat.player.exposed > 0) dmg = Math.floor(dmg * 1.5);
    return Math.max(0, dmg);
  }

  function intentLabel(e, state) {
    const it = e.intent;
    if (!it) return '';
    if (it.k === 'attack') {
      const d = intentDamage(e, state);
      return '⚔ ' + d + (it.hits > 1 ? '×' + it.hits : '');
    }
    if (it.k === 'defend') return '🛡 BLOCK ' + it.block;
    if (it.k === 'buff') return '⬆ STR +' + it.str;
    if (it.k === 'debuff') return '⬇ ' + [it.weak ? 'Weak ' + it.weak : '', it.exposed ? 'Exposed ' + it.exposed : ''].filter(Boolean).join(' + ');
    if (it.k === 'charge') return '⚠ CHARGING';
    if (it.k === 'summon') return '✦ SUMMON';
    return '';
  }

  TB.ENEMIES = ENEMIES;
  TB.NORMAL_ENEMY_IDS = NORMAL_IDS;
  TB.ELITE_ENEMY_IDS = ELITE_IDS;
  TB.makeEnemy = makeEnemy;
  TB.chooseIntent = chooseIntent;
  TB.intentDamage = intentDamage;
  TB.intentLabel = intentLabel;
})();
