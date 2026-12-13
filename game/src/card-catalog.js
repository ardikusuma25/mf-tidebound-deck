// card-catalog.js — every card in TIDEBOUND: starter deck + draft pool.
// Three archetypes: WAVE (multi-hit, Soaked), REEF (Block, Coral thorns),
// LANTERN (draw, energy, Ember burn, Exhaust). 1 energy ≈ 6 damage / 5 Block.
// fx keys: dmg hits block draw energy soaked weak ember coral str heal
//          soakedAll emberAll weakAll doubleBlock pow{...}
// tide: 'high' | 'low' | null — tideFx is the bonus when the tide matches.
// text tokens: {d} damage {h} hits {b} block {n} draw {s} soaked {w} weak
//              {e} ember {c} coral — filled with effective (boosted) numbers.
(function () {
  'use strict';
  const TB = window.TB;

  // id, name, cost, type, archetype, rarity, target, tide, keywords, glyph, text, fx, tideFx, upgradeFx
  const ROWS = [
    // ---- starter deck (weak on purpose; thinning and drafting fix it) ----
    ['strike', 'Lantern Strike', 1, 'attack', 'starter', 'starter', 'enemy', null, [], '⚔', 'Deal {d} damage.', { dmg: 6 }, null, { dmg: 9 }],
    ['guard', 'Tide Guard', 1, 'skill', 'starter', 'starter', 'self', null, [], '🛡', 'Gain {b} Block.', { block: 5 }, null, { block: 8 }],
    ['first-light', 'First Light', 1, 'attack', 'lantern', 'starter', 'enemy', 'high', ['innate'], '🏮', 'Innate. Deal {d} damage. Apply {e} Ember.', { dmg: 5, ember: 2 }, { dmg: 4 }, { dmg: 7, ember: 3 }],
    ['riptide', 'Riptide', 1, 'attack', 'wave', 'starter', 'enemy', 'low', [], '🌊', 'Deal {d} damage. Draw {n} card.', { dmg: 5, draw: 1 }, { dmg: 3 }, { dmg: 7, draw: 1 }],
    // ---- WAVE commons ----
    ['crest-slash', 'Crest Slash', 1, 'attack', 'wave', 'common', 'enemy', 'high', [], '🌊', 'Deal {d} damage.', { dmg: 7 }, { dmg: 4 }, { dmg: 10 }],
    ['twin-breakers', 'Twin Breakers', 1, 'attack', 'wave', 'common', 'enemy', 'low', [], '🌊', 'Deal {d} damage {h} times.', { dmg: 4, hits: 2 }, { dmg: 1 }, { dmg: 5, hits: 2 }],
    ['salt-spray', 'Salt Spray', 1, 'attack', 'wave', 'common', 'enemy', null, [], '💧', 'Deal {d} damage. Apply {s} Soaked.', { dmg: 5, soaked: 2 }, null, { dmg: 7, soaked: 2 }],
    ['foam-dart', 'Foam Dart', 0, 'attack', 'wave', 'common', 'enemy', 'high', [], '🫧', 'Deal {d} damage.', { dmg: 4 }, { dmg: 3 }, { dmg: 6 }],
    ['undertow', 'Undertow', 2, 'attack', 'wave', 'common', 'enemy', 'low', [], '🌀', 'Deal {d} damage. Apply {w} Weak.', { dmg: 12, weak: 1 }, { draw: 1 }, { dmg: 16, weak: 1 }],
    ['breaker-wave', 'Breaker Wave', 2, 'attack', 'wave', 'common', 'all', 'high', [], '🌊', 'Deal {d} damage to ALL enemies.', { dmg: 8 }, { dmg: 4 }, { dmg: 11 }],
    ['drench', 'Drench', 1, 'skill', 'wave', 'common', 'enemy', null, [], '💧', 'Apply {s} Soaked and {w} Weak.', { soaked: 3, weak: 1 }, null, { soaked: 4, weak: 2 }],
    ['surge-step', 'Surge Step', 0, 'skill', 'wave', 'common', 'self', 'low', [], '👣', 'Gain {b} Block. Draw {n} card.', { block: 3, draw: 1 }, { block: 3 }, { block: 5, draw: 1 }],
    // ---- WAVE uncommons / rares ----
    ['maelstrom', 'Maelstrom', 2, 'attack', 'wave', 'uncommon', 'enemy', 'high', [], '🌀', 'Deal {d} damage {h} times.', { dmg: 4, hits: 3 }, { dmg: 1 }, { dmg: 5, hits: 3 }],
    ['riptide-hook', 'Riptide Hook', 1, 'attack', 'wave', 'uncommon', 'enemy', null, ['retain'], '🪝', 'Retain. Deal {d} damage. If Soaked, draw {n}.', { dmg: 7, drawIfSoaked: 1 }, null, { dmg: 10, drawIfSoaked: 1 }],
    ['storm-surge', 'Storm Surge', 2, 'skill', 'wave', 'uncommon', 'self', 'high', [], '⛈', 'Gain {b} Block. Apply {s} Soaked to ALL.', { block: 9, soakedAll: 2 }, { block: 5 }, { block: 13, soakedAll: 2 }],
    ['tsunami', 'Tsunami', 3, 'attack', 'wave', 'rare', 'all', 'high', ['exhaust'], '🌊', 'Deal {d} damage to ALL. Apply {s} Soaked to ALL. Exhaust.', { dmg: 16, soakedAll: 2 }, { dmg: 8 }, { dmg: 22, soakedAll: 3 }],
    ['king-tide', 'King Tide', 2, 'power', 'wave', 'rare', 'self', null, [], '👑', 'Power: your tide bonuses deal +3 more.', { pow: { tideDmg: 3 } }, null, { pow: { tideDmg: 5 } }],
    ['harbor-spear', 'Harbor Spear', 1, 'attack', 'wave', 'uncommon', 'enemy', 'low', ['retain'], '🔱', 'Retain. Deal {d} damage. Apply {s} Soaked.', { dmg: 8, soaked: 1 }, { dmg: 4 }, { dmg: 11, soaked: 2 }],
    // ---- REEF commons ----
    ['coral-wall', 'Coral Wall', 1, 'skill', 'reef', 'common', 'self', 'low', [], '🪸', 'Gain {b} Block and {c} Coral.', { block: 6, coral: 2 }, { block: 4 }, { block: 9, coral: 3 }],
    ['barnacle-bash', 'Barnacle Bash', 1, 'attack', 'reef', 'common', 'enemy', null, [], '🐚', 'Deal {d} damage. Gain {b} Block.', { dmg: 5, block: 4 }, null, { dmg: 7, block: 6 }],
    ['reef-shelter', 'Reef Shelter', 2, 'skill', 'reef', 'common', 'self', 'high', [], '🪸', 'Gain {b} Block.', { block: 12 }, { block: 6 }, { block: 16 }],
    ['spine-volley', 'Spine Volley', 1, 'attack', 'reef', 'common', 'enemy', 'low', [], '🦔', 'Deal {d} damage. Gain {c} Coral.', { dmg: 6, coral: 2 }, { coral: 2 }, { dmg: 8, coral: 3 }],
    ['tide-pool', 'Tide Pool', 1, 'skill', 'reef', 'common', 'self', 'low', ['retain'], '🪣', 'Retain. Gain {b} Block. Heal {heal} HP.', { block: 5, heal: 2 }, { heal: 3 }, { block: 8, heal: 3 }],
    ['anchor-drop', 'Anchor Drop', 2, 'attack', 'reef', 'common', 'enemy', null, [], '⚓', 'Deal {d} damage. Apply {w} Weak.', { dmg: 13, weak: 2 }, null, { dmg: 17, weak: 2 }],
    // ---- REEF uncommons / rares ----
    ['living-reef', 'Living Reef', 2, 'power', 'reef', 'uncommon', 'self', null, [], '🪸', 'Power: gain {c} Coral at the start of your turn.', { pow: { coralPerTurn: 3 } }, null, { pow: { coralPerTurn: 4 } }],
    ['bulwark', 'Bulwark', 2, 'skill', 'reef', 'uncommon', 'self', 'low', [], '🧱', 'Double your Block. Gain {b} Block.', { doubleBlock: 1, block: 4 }, { block: 6 }, { doubleBlock: 1, block: 8 }],
    ['thorn-tide', 'Thorn Tide', 1, 'attack', 'reef', 'uncommon', 'all', 'low', [], '🌵', 'Deal {d} damage to ALL. Gain {c} Coral.', { dmg: 6, coral: 3 }, { dmg: 3 }, { dmg: 9, coral: 4 }],
    ['fortress-atoll', 'Fortress Atoll', 3, 'power', 'reef', 'rare', 'self', null, [], '🏰', 'Power: gain {b} Block at the start of your turn.', { pow: { blockPerTurn: 7 } }, null, { pow: { blockPerTurn: 10 } }],
    ['leviathan-shell', 'Leviathan Shell', 2, 'skill', 'reef', 'rare', 'self', 'high', ['exhaust'], '🐢', 'Gain {b} Block and {c} Coral. Exhaust.', { block: 18, coral: 5 }, { block: 8 }, { block: 24, coral: 7 }],
    ['kelp-bind', 'Kelp Bind', 1, 'skill', 'reef', 'common', 'enemy', null, [], '🌿', 'Apply {w} Weak. Gain {b} Block.', { weak: 2, block: 5 }, null, { weak: 3, block: 7 }],
    // ---- LANTERN commons ----
    ['kindle', 'Kindle', 1, 'attack', 'lantern', 'common', 'enemy', null, [], '🔥', 'Deal {d} damage. Apply {e} Ember.', { dmg: 6, ember: 3 }, null, { dmg: 8, ember: 4 }],
    ['oil-flask', 'Oil Flask', 0, 'skill', 'lantern', 'common', 'enemy', 'low', ['exhaust'], '🫙', 'Apply {e} Ember. Exhaust.', { ember: 5 }, { ember: 3 }, { ember: 8 }],
    ['bright-idea', 'Bright Idea', 0, 'skill', 'lantern', 'common', 'self', 'high', ['exhaust'], '💡', 'Draw {n} cards. Exhaust.', { draw: 2 }, { draw: 1 }, { draw: 3 }],
    ['lantern-swing', 'Lantern Swing', 1, 'attack', 'lantern', 'common', 'enemy', 'high', [], '🏮', 'Deal {d} damage. Draw {n} card.', { dmg: 6, draw: 1 }, { dmg: 3 }, { dmg: 9, draw: 1 }],
    ['wick-trim', 'Wick Trim', 1, 'skill', 'lantern', 'common', 'self', null, [], '✂', 'Gain 1 Energy. Draw {n} card.', { energy: 1, draw: 1 }, null, { energy: 1, draw: 2 }],
    ['ember-ward', 'Ember Ward', 1, 'skill', 'lantern', 'common', 'self', 'low', [], '🕯', 'Gain {b} Block. Apply {e} Ember to ALL.', { block: 6, emberAll: 2 }, { block: 4 }, { block: 9, emberAll: 3 }],
    // ---- LANTERN uncommons / rares ----
    ['flare-burst', 'Flare Burst', 2, 'attack', 'lantern', 'uncommon', 'all', 'high', [], '🎆', 'Deal {d} damage to ALL. Apply {e} Ember to ALL.', { dmg: 9, emberAll: 3 }, { dmg: 4 }, { dmg: 13, emberAll: 4 }],
    ['second-wind', 'Second Wind', 1, 'skill', 'lantern', 'uncommon', 'self', null, ['exhaust'], '🌬', 'Gain 2 Energy. Exhaust.', { energy: 2 }, null, { energy: 2, draw: 1 }],
    ['keeper-stance', 'Keeper Stance', 1, 'power', 'lantern', 'uncommon', 'self', null, [], '🧘', 'Power: gain 1 Strength at the start of your turn.', { pow: { strPerTurn: 1 } }, null, { pow: { strPerTurn: 1, blockPerTurn: 3 } }],
    ['storm-lantern', 'Storm Lantern', 2, 'power', 'lantern', 'rare', 'self', null, [], '🏮', 'Power: gain 1 Energy at the start of your turn.', { pow: { energyPerTurn: 1 } }, null, { pow: { energyPerTurn: 1, drawPerTurn: 1 } }],
    ['beacon-flare', 'Beacon Flare', 2, 'attack', 'lantern', 'rare', 'enemy', 'high', ['retain'], '🔦', 'Retain. Deal {d} damage. Apply {e} Ember.', { dmg: 14, ember: 5 }, { dmg: 8 }, { dmg: 19, ember: 7 }],
    ['dawn-keeper', 'Dawn Keeper', 3, 'attack', 'lantern', 'rare', 'enemy', 'low', ['exhaust'], '🌅', 'Deal {d} damage. Heal {heal} HP. Exhaust.', { dmg: 20, heal: 6 }, { dmg: 8 }, { dmg: 27, heal: 9 }],
  ];

  const CARDS = {};
  for (const r of ROWS) {
    CARDS[r[0]] = {
      id: r[0], name: r[1], cost: r[2], type: r[3], arch: r[4], rarity: r[5],
      target: r[6], tide: r[7], kw: r[8], glyph: r[9], text: r[10],
      fx: r[11], tideFx: r[12], upFx: r[13],
    };
  }

  // Upgrades that add an effect the base text never mentions get their own
  // face text, so the card never hides (or understates) what it does.
  CARDS['king-tide'].textUp = 'Power: your tide bonuses deal +5 more.';
  CARDS['second-wind'].textUp = 'Gain 2 Energy. Draw 1 card. Exhaust.';
  CARDS['keeper-stance'].textUp = 'Power: gain 1 Strength and 3 Block at the start of your turn.';
  CARDS['storm-lantern'].textUp = 'Power: gain 1 Energy and draw 1 card at the start of your turn.';

  const POOL = ROWS.filter(r => r[5] !== 'starter').map(r => r[0]);
  const STARTER_DECK = ['strike', 'strike', 'strike', 'strike', 'guard', 'guard', 'guard', 'guard', 'first-light', 'riptide'];

  let nextUid = 1;
  function makeCard(id, up) { return { uid: nextUid++, id: id, up: !!up }; }
  function defOf(inst) { return CARDS[inst.id]; }
  function baseFx(inst) { const d = defOf(inst); return inst.up ? d.upFx : d.fx; }
  function displayName(inst) { return defOf(inst).name + (inst.up ? '+' : ''); }

  // Draft one card id by rarity weights (elite/boss drafts are richer).
  function draftCardId(rng, rich) {
    const rarity = rng.weighted(rich
      ? [['common', 30], ['uncommon', 45], ['rare', 25]]
      : [['common', 62], ['uncommon', 30], ['rare', 8]]);
    const ids = POOL.filter(id => CARDS[id].rarity === rarity);
    return rng.pick(ids);
  }

  TB.CARDS = CARDS;
  TB.CARD_POOL = POOL;
  TB.STARTER_DECK = STARTER_DECK;
  TB.makeCard = makeCard;
  TB.defOf = defOf;
  TB.baseFx = baseFx;
  TB.displayName = displayName;
  TB.draftCardId = draftCardId;
})();
