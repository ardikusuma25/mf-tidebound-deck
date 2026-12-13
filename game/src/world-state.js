// world-state.js — one run of TIDEBOUND: keeper, deck, gold, relics, map,
// and the screens between fights (reward draft, shop, rest, mystery event).
(function () {
  'use strict';
  const TB = window.TB;

  function newRun(seed) {
    const rng = TB.makeRng(seed);
    TB.S = {
      screen: 'title', seed: seed, rng: rng,
      hp: 75, maxhp: 75, gold: 99,
      deck: TB.STARTER_DECK.map(id => TB.makeCard(id)),
      relics: [], map: TB.generateMap(rng),
      nodeId: null, floor: 0,
      combat: null, reward: null, shop: null, event: null, rest: null,
      overlay: null,          // 'deck' | 'upgrade' | 'remove' | null
      selected: -1, targetIdx: 0,
      floaters: [], particles: [], shake: 0, cardAnim: null,
      message: '', muted: false, shotMode: false, frozen: false,
      stats: { kills: 0, turns: 0, cardsPlayed: 0, goldEarned: 0, elites: 0 },
      removeCost: 75, result: null,
    };
    return TB.S;
  }

  function hasRelic(id) { return TB.S.relics.indexOf(id) >= 0; }

  function gainRelic(id) {
    const S = TB.S;
    if (!id || hasRelic(id)) return;
    S.relics.push(id);
    if (id === 'whale-rib') { S.maxhp += 12; S.hp = Math.min(S.maxhp, S.hp + 12); }
    TB.sfx('relic');
  }

  function randomRelic() {
    const ids = TB.unownedRelicIds(TB.S.relics);
    return ids.length ? TB.S.rng.pick(ids) : null;
  }

  function heal(amount) {
    const S = TB.S;
    S.hp = Math.min(S.maxhp, S.hp + amount);
  }

  // Sail to a reachable island and open whatever waits there.
  function enterNode(node) {
    const S = TB.S;
    node.visited = true;
    S.nodeId = node.id;
    S.floor = node.floor + 1;
    S.message = '';
    S.selected = -1;
    if (node.type === 'fight' || node.type === 'elite' || node.type === 'boss') {
      TB.startCombat(node.type);
    } else if (node.type === 'shop') {
      openShop();
    } else if (node.type === 'rest') {
      S.screen = 'rest';
      S.rest = { done: false };
    } else if (node.type === 'event') {
      openEvent();
    }
  }

  // After a won fight: gold, a draft of 3 cards (skip is a real choice —
  // a thin deck draws its best cards more often), elites also grant a relic.
  function onCombatWin(kind) {
    const S = TB.S;
    if (kind === 'boss') { endRun(true); return; }
    let gold = kind === 'elite' ? S.rng.int(35, 55) : S.rng.int(16, 32);
    if (hasRelic('salt-coin')) gold = Math.round(gold * 1.4);
    S.gold += gold;
    S.stats.goldEarned += gold;
    heal(8); // the lantern mends you a little after every fight
    if (hasRelic('gull-feather')) heal(4);
    const choices = [];
    while (choices.length < 3) {
      const id = TB.draftCardId(S.rng, kind === 'elite');
      if (choices.indexOf(id) < 0) choices.push(id);
    }
    S.reward = {
      gold: gold, choices: choices, kind: kind,
      relic: kind === 'elite' ? randomRelic() : null, taken: false,
    };
    if (S.reward.relic) gainRelic(S.reward.relic);
    S.message = '';
    S.screen = 'reward';
    TB.sfx('gold');
  }

  function takeRewardCard(index) {
    const S = TB.S;
    if (!S.reward || S.reward.taken) return;
    if (index >= S.reward.choices.length) return;
    if (index >= 0) S.deck.push(TB.makeCard(S.reward.choices[index]));
    S.reward.taken = true;
    S.screen = 'map';
  }

  function price(base) {
    return hasRelic('harbor-bell') ? Math.round(base * 0.8) : base;
  }

  function openShop() {
    const S = TB.S;
    const cards = [];
    while (cards.length < 3) {
      const id = TB.draftCardId(S.rng, true);
      if (!cards.some(c => c.id === id)) {
        const rarity = TB.CARDS[id].rarity;
        cards.push({ id: id, price: price(rarity === 'rare' ? 150 : rarity === 'uncommon' ? 90 : 55), sold: false });
      }
    }
    const relic = randomRelic();
    S.shop = { cards: cards, relic: relic, relicPrice: price(160), relicSold: false };
    S.screen = 'shop';
  }

  function buyShopCard(i) {
    const S = TB.S, item = S.shop.cards[i];
    if (!item || item.sold || S.gold < item.price) return false;
    S.gold -= item.price; item.sold = true;
    S.deck.push(TB.makeCard(item.id));
    TB.sfx('gold');
    return true;
  }

  function buyShopRelic() {
    const S = TB.S;
    if (!S.shop.relic || S.shop.relicSold || S.gold < S.shop.relicPrice) return false;
    S.gold -= S.shop.relicPrice; S.shop.relicSold = true;
    gainRelic(S.shop.relic);
    return true;
  }

  // Card removal = deck thinning, as strong as adding a good card.
  function removeCardAt(deckIndex) {
    const S = TB.S;
    if (!S.deck[deckIndex] || S.deck.length <= 5) return false; // keep a playable deck
    if (S.screen === 'shop') {
      if (S.gold < S.removeCost) return false;
      S.gold -= S.removeCost;
      S.removeCost += 25;
    }
    S.deck.splice(deckIndex, 1);
    S.overlay = null;
    TB.sfx('card');
    return true;
  }

  // One formula for the number the rest screen promises and the heal itself.
  function restHealAmount() {
    const S = TB.S;
    let amount = Math.round(S.maxhp * 0.3);
    if (hasRelic('harbor-bell')) amount = Math.round(amount * 1.5);
    return amount;
  }

  function restHeal() {
    const S = TB.S;
    if (!S.rest || S.rest.done) return;
    const amount = restHealAmount();
    heal(amount);
    S.rest = { done: true, text: 'You rest by the lantern and heal ' + amount + ' HP.' };
    TB.sfx('relic');
  }

  function upgradeCardAt(deckIndex) {
    const S = TB.S;
    if (!S.deck[deckIndex] || S.deck[deckIndex].up) return false;
    if (S.screen === 'rest' && S.rest && S.rest.done) return false;
    S.deck[deckIndex].up = true;
    S.overlay = null;
    if (S.screen === 'rest') S.rest = { done: true, text: TB.displayName(S.deck[deckIndex]) + ' burns brighter now.' };
    TB.sfx('relic');
    return true;
  }

  const EVENTS = [
    { title: 'The Drowned Shrine', body: 'A shrine bell tolls under the waves. An offering bowl floats, impossibly dry.',
      choices: [
        { label: 'Offer 40 gold', can: S => S.gold >= 40, apply: S => { S.gold -= 40; gainRelic(randomRelic()); return 'The bell answers. A relic rises from the deep.'; } },
        { label: 'Ring the bell yourself', can: () => true, apply: S => { S.hp = Math.max(1, S.hp - 8); S.deck.push(TB.makeCard(TB.draftCardId(S.rng, true))); return 'The toll shakes your bones (-8 HP), but a card washes ashore.'; } },
        { label: 'Sail on', can: () => true, apply: () => 'Some bells are best left sleeping.' }] },
    { title: 'A Gull With a Map', body: 'A huge gull drops a chart at your feet and stares, clearly expecting payment.',
      choices: [
        { label: 'Pay 30 gold', can: S => S.gold >= 30, apply: S => { S.gold -= 30; heal(18); return 'The chart marks a warm spring. Heal 18 HP.'; } },
        { label: 'Trade a card', can: S => S.deck.length > 6, apply: S => { S.deck.splice(S.rng.int(0, S.deck.length - 1), 1); S.deck.push(TB.makeCard(TB.draftCardId(S.rng, true), true)); return 'The gull takes a card and leaves a brighter one.'; } },
        { label: 'Shoo it away', can: () => true, apply: S => { S.gold += 15; return 'It drops 15 gold fleeing. Fair enough.'; } }] },
    { title: 'The Still Lagoon', body: 'Water like glass. Your reflection holds a lantern you do not recognise.',
      choices: [
        { label: 'Drink deeply', can: () => true, apply: S => { S.maxhp += 6; heal(6); return '+6 Max HP. The reflection smiles.'; } },
        { label: 'Meditate on the tide', can: () => true, apply: S => { const c = S.deck.find(x => !x.up); if (c) c.up = true; return 'One card is upgraded by stillness.'; } },
        { label: 'Leave it still', can: () => true, apply: () => 'You row away quietly.' }] },
    { title: 'Wreck of the Bright Anne', body: 'A lantern-ship wreck, hold full of oil and somebody else\'s gold.',
      choices: [
        { label: 'Dive for the hold', can: () => true, apply: S => { if (S.rng.chance(0.6)) { S.gold += 90; return 'You surface with 90 gold!'; } S.hp = Math.max(1, S.hp - 12); S.gold += 40; return 'A shard-crab objects (-12 HP), but you grab 40 gold.'; } },
        { label: 'Take only the oil', can: () => true, apply: S => { heal(12); return 'Warm oil, warm soup. Heal 12 HP.'; } }] },
  ];

  function openEvent() {
    const S = TB.S;
    S.event = { def: S.rng.pick(EVENTS), outcome: null };
    S.screen = 'event';
  }

  function chooseEvent(i) {
    const S = TB.S;
    if (!S.event) return;
    const choice = S.event.def.choices[i];
    if (!choice || S.event.outcome || !choice.can(S)) return;
    S.event.outcome = choice.apply(S);
    TB.sfx('click');
  }

  function endRun(won) {
    const S = TB.S;
    S.screen = 'end';
    S.result = { won: won, floor: S.floor };
    TB.sfx(won ? 'win' : 'lose');
  }

  TB.newRun = newRun;
  TB.hasRelic = hasRelic;
  TB.gainRelic = gainRelic;
  TB.randomRelic = randomRelic;
  TB.heal = heal;
  TB.enterNode = enterNode;
  TB.onCombatWin = onCombatWin;
  TB.takeRewardCard = takeRewardCard;
  TB.openShop = openShop;
  TB.buyShopCard = buyShopCard;
  TB.buyShopRelic = buyShopRelic;
  TB.removeCardAt = removeCardAt;
  TB.restHeal = restHeal;
  TB.restHealAmount = restHealAmount;
  TB.upgradeCardAt = upgradeCardAt;
  TB.openEvent = openEvent;
  TB.chooseEvent = chooseEvent;
  TB.endRun = endRun;
})();
