// screenshot-staging.js — deterministic ?shot=cover|map|reward|boss scenes.
// Real game state, frozen mid-run: the same screens a player reaches,
// staged rich so one glance proves the whole game.
(function () {
  'use strict';
  const TB = window.TB;

  function enrichRun() {
    const S = TB.S;
    S.deck = TB.STARTER_DECK.concat([
      'crest-slash', 'coral-wall', 'kindle', 'maelstrom', 'living-reef',
      'flare-burst', 'lantern-swing', 'salt-spray', 'bulwark', 'bright-idea',
    ]).map(id => TB.makeCard(id));
    S.deck[10].up = true;
    S.deck[12].up = true;
    for (const id of ['brass-lantern', 'tide-compass', 'coral-heart', 'storm-bottle']) TB.gainRelic(id);
    S.gold = 143;
    S.stats.kills = 11;
  }

  function stageHand(ids) {
    const C = TB.S.combat;
    C.hand = ids.map(id => TB.makeCard(id));
    C.drawPile = TB.S.deck.slice(0, 12);
    C.discard = TB.S.deck.slice(12, 19);
    C.exhaustPile = [TB.makeCard('oil-flask'), TB.makeCard('second-wind')];
    // The staged deck is exactly the cards on the table: hand + piles.
    TB.S.deck = C.hand.concat(C.drawPile, C.discard, C.exhaustPile);
  }

  function applyShot(name, seed) {
    if (['cover', 'map', 'reward', 'boss'].indexOf(name) < 0) {
      TB.newRun(seed); // unknown scene: a plain, unfrozen run at the title
      TB.S.screen = 'title';
      return TB.S;
    }
    TB.newRun(seed);
    const S = TB.S;
    S.shotMode = true;
    S.frozen = true;
    enrichRun();

    if (name === 'cover') {
      S.floor = 7;
      S.hp = 58;
      TB.startCombat('fight', ['storm-wraith', 'reef-golem']);
      const C = S.combat;
      C.turn = 3;
      C.tide = 'high';
      C.energy = 3;
      C.player.block = 9;
      C.player.coral = 4;
      C.enemies[0].hp = 31;
      C.enemies[0].soaked = 2;
      C.enemies[0].intent = { k: 'attack', dmg: 13 }; // +1 floor bonus shows ⚔ 14
      C.enemies[1].hp = 48;
      C.enemies[1].ember = 3;
      C.enemies[1].intent = { k: 'defend', block: 12 };
      stageHand(['crest-slash', 'coral-wall', 'kindle', 'breaker-wave', 'bright-idea']);
      S.message = '▲ HIGH TIDE — Crest Slash and Breaker Wave are boosted!';
    } else if (name === 'map') {
      // Ink a visited path up to island 6, leave the next hop glowing.
      S.floor = 6;
      let node = S.map.floors[0][1];
      for (let f = 0; f < 6; f++) {
        node.visited = true;
        S.nodeId = node.id;
        if (f < 5) node = S.map.byId[node.next[0]];
      }
      S.hp = 61;
      S.screen = 'map';
    } else if (name === 'reward') {
      S.floor = 8;
      S.hp = 52;
      TB.gainRelic('ember-locket');
      S.reward = {
        gold: 47, kind: 'elite', relic: 'ember-locket', taken: false,
        choices: ['tsunami', 'fortress-atoll', 'beacon-flare'],
      };
      S.screen = 'reward';
    } else if (name === 'boss') {
      S.floor = 15;
      S.hp = 44;
      TB.startCombat('boss', ['monsoon-leviathan']);
      const C = S.combat;
      const boss = C.enemies[0];
      boss.hp = Math.floor(boss.maxhp * 0.42);
      boss.phase = 2;
      boss.str = 3;
      boss.soaked = 2;
      boss.ember = 5;
      boss.intent = { k: 'attack', dmg: 4, hits: 3 }; // +2 boss +3 STR shows ⚔ 9×3
      C.turn = 6;
      C.tide = 'low';
      C.energy = 3;
      C.player.block = 14;
      C.player.coral = 6;
      C.player.str = 2;
      stageHand(['twin-breakers', 'leviathan-shell', 'beacon-flare', 'maelstrom', 'wick-trim']);
      S.message = '▼ LOW TIDE — Twin Breakers is boosted. Phase 2!';
    }
    return S;
  }

  TB.applyShot = applyShot;
})();
