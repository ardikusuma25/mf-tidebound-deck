// relic-catalog.js — passive rule-changers. Elites and shops grant these.
(function () {
  'use strict';
  const TB = window.TB;

  const RELICS = {
    'brass-lantern': { name: 'Brass Lantern', glyph: '🏮', text: 'Start each combat with +1 Energy.' },
    'tide-compass': { name: 'Tide Compass', glyph: '🧭', text: 'Tide bonuses deal +2 more damage and Block.' },
    'coral-heart': { name: 'Coral Heart', glyph: '🪸', text: 'Start each combat with 4 Coral.' },
    'storm-bottle': { name: 'Storm Bottle', glyph: '🍾', text: 'Draw 2 extra cards on turn 1.' },
    'gull-feather': { name: 'Gull Feather', glyph: '🪶', text: 'Heal 4 HP after each combat.' },
    'whale-rib': { name: 'Whale Rib', glyph: '🦴', text: '+12 Max HP. Heal 12 now.' },
    'salt-coin': { name: 'Salt Coin', glyph: '🪙', text: 'Gain 40% more gold from fights.' },
    'reef-anchor': { name: 'Reef Anchor', glyph: '⚓', text: 'Keep half your Block between turns.' },
    'ember-locket': { name: 'Ember Locket', glyph: '🔥', text: 'Enemies start combat with 3 Ember.' },
    'captain-knot': { name: "Captain's Knot", glyph: '🪢', text: 'Start each combat with 1 Strength.' },
    'moon-shell': { name: 'Moon Shell', glyph: '🐚', text: 'Every 3rd turn, gain +1 Energy.' },
    'harbor-bell': { name: 'Harbor Bell', glyph: '🔔', text: 'Rest sites heal 50% more. Shops are 20% cheaper.' },
  };

  function unownedRelicIds(owned) {
    return Object.keys(RELICS).filter(id => owned.indexOf(id) < 0);
  }

  TB.RELICS = RELICS;
  TB.unownedRelicIds = unownedRelicIds;
})();
