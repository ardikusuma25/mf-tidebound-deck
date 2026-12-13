// tide-system.js — TIDEBOUND's signature mechanic.
// The tide alternates every turn: HIGH TIDE on odd turns, LOW TIDE on even.
// Cards marked ▲ (high) or ▼ (low) gain their tideFx bonus when played in
// the matching tide, so play order and Retain cards become a real plan.
(function () {
  'use strict';
  const TB = window.TB;

  function tideOfTurn(turn) { return turn % 2 === 1 ? 'high' : 'low'; }
  function tideName(tide) { return tide === 'high' ? 'HIGH TIDE' : 'LOW TIDE'; }
  function tideArrow(tide) { return tide === 'high' ? '▲' : '▼'; }

  function isBoosted(inst, combat) {
    const d = TB.defOf(inst);
    return !!d.tide && !!combat && d.tide === combat.tide;
  }

  // Effective fx = base (or upgraded) fx plus the tide bonus when boosted.
  // Tide Compass / King Tide add extra damage & Block to the bonus.
  function effectiveFx(inst, state) {
    const d = TB.defOf(inst);
    const fx = Object.assign({}, TB.baseFx(inst));
    if (fx.pow) fx.pow = Object.assign({}, fx.pow);
    const combat = state && state.screen === 'combat' ? state.combat : null;
    if (d.tideFx && combat && d.tide === combat.tide) {
      let extra = 0;
      if (state.relics.indexOf('tide-compass') >= 0) extra += 2;
      for (const p of combat.powers) if (p.pow.tideDmg) extra += p.pow.tideDmg;
      for (const k of Object.keys(d.tideFx)) {
        fx[k] = (fx[k] || 0) + d.tideFx[k] + ((k === 'dmg' || k === 'block') ? extra : 0);
      }
    }
    return fx;
  }

  // Fill a card's rules text with effective numbers. Returns segments so the
  // renderer can highlight boosted numbers in gold.
  function cardTextSegments(inst, state) {
    const d = TB.defOf(inst);
    const fx = effectiveFx(inst, state);
    const base = TB.baseFx(inst);
    const inCombat = !!(state && state.screen === 'combat' && state.combat);
    // The printed damage is the damage that lands: Strength and Weak on the
    // keeper are folded in (Soaked/Block on the target still apply on top).
    const dmgShown = v => v ? Math.max(0, Math.floor(
      (v + (inCombat ? state.combat.player.str : 0)) *
      (inCombat && state.combat.player.weak > 0 ? 0.75 : 1))) : 0;
    const values = {
      d: dmgShown(fx.dmg), h: fx.hits || 1, b: fx.block || (fx.pow && fx.pow.blockPerTurn) || 0,
      n: fx.draw || fx.drawIfSoaked || 0,
      s: fx.soaked || fx.soakedAll || 0, w: fx.weak || fx.weakAll || 0,
      e: fx.ember || fx.emberAll || 0, c: fx.coral || (fx.pow && fx.pow.coralPerTurn) || 0,
      heal: fx.heal || 0,
    };
    const baseValues = {
      d: dmgShown(base.dmg), h: base.hits || 1, b: base.block || (base.pow && base.pow.blockPerTurn) || 0,
      n: base.draw || base.drawIfSoaked || 0,
      s: base.soaked || base.soakedAll || 0, w: base.weak || base.weakAll || 0,
      e: base.ember || base.emberAll || 0, c: base.coral || (base.pow && base.pow.coralPerTurn) || 0,
      heal: base.heal || 0,
    };
    const boosted = inCombat && isBoosted(inst, state.combat);
    const parts = (inst.up && d.textUp ? d.textUp : d.text).split(/(\{[a-z]+\})/g);
    return parts.filter(p => p !== '').map(p => {
      const m = p.match(/^\{([a-z]+)\}$/);
      if (!m) return { text: p, hot: false };
      const key = m[1];
      return { text: String(values[key]), hot: boosted && values[key] !== baseValues[key] };
    });
  }

  function cardText(inst, state) {
    return cardTextSegments(inst, state).map(s => s.text).join('');
  }

  TB.tideOfTurn = tideOfTurn;
  TB.tideName = tideName;
  TB.tideArrow = tideArrow;
  TB.isBoosted = isBoosted;
  TB.effectiveFx = effectiveFx;
  TB.cardTextSegments = cardTextSegments;
  TB.cardText = cardText;
})();
