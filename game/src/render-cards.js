// render-cards.js — card faces and shared canvas drawing helpers.
// A card must read at a glance: big cost orb, name, archetype colour,
// tide arrow, and rules text with boosted numbers lit gold.
(function () {
  'use strict';
  const TB = window.TB;
  TB.hits = [];

  const ARCH = {
    wave: { bg: '#0d3a5c', edge: '#38c8f0', name: 'WAVE' },
    reef: { bg: '#0d4034', edge: '#3fe0a0', name: 'REEF' },
    lantern: { bg: '#4a2c08', edge: '#ffb35c', name: 'LANTERN' },
    starter: { bg: '#26313d', edge: '#9fb7c9', name: 'KEEPER' },
  };
  const RARITY = { starter: '#9fb7c9', common: '#e8f2f8', uncommon: '#4dd8ff', rare: '#ffd166' };

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function hit(x, y, w, h, action, data) {
    TB.hits.push({ x: x, y: y, w: w, h: h, action: action, data: data });
  }

  function label(ctx, text, x, y, size, color, align, weight) {
    ctx.font = (weight || 700) + ' ' + size + 'px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = color || '#fff';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  }

  // Word-wrap plain text to maxWidth; returns lines.
  function wrap(ctx, text, maxWidth, size, weight) {
    ctx.font = (weight || 600) + ' ' + size + 'px "Segoe UI", system-ui, sans-serif';
    const words = String(text).split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; }
      else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }

  // Draw one card face. opts: {selected, dim, hover, price}
  function drawCard(ctx, x, y, w, h, inst, opts) {
    opts = opts || {};
    const S = TB.S, def = TB.defOf(inst), arch = ARCH[def.arch];
    const boosted = S.screen === 'combat' && TB.isBoosted(inst, S.combat);
    ctx.save();
    if (opts.dim) ctx.globalAlpha = 0.55;
    // body
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, arch.bg);
    grad.addColorStop(1, '#081826');
    rr(ctx, x, y, w, h, 14);
    ctx.fillStyle = grad; ctx.fill();
    ctx.lineWidth = opts.selected ? 5 : 3;
    ctx.strokeStyle = opts.selected ? '#ffd166' : arch.edge;
    ctx.stroke();
    if (boosted) {
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255,209,102,0.9)';
      rr(ctx, x + 5, y + 5, w - 10, h - 10, 10); ctx.stroke();
    }
    // name (up to two lines)
    const nameLines = wrap(ctx, TB.displayName(inst), w - 52, 17, 800).slice(0, 2);
    nameLines.forEach((ln, i) => label(ctx, ln, x + 44, y + 20 + i * 18, 17, '#ffffff', 'left', 800));
    // cost orb
    ctx.beginPath(); ctx.arc(x + 24, y + 24, 19, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd166'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#8a5a00'; ctx.stroke();
    label(ctx, String(def.cost), x + 24, y + 25, 24, '#3a2400', 'center', 900);
    // art window: archetype scene + big glyph
    const ay = y + 52, ah = h * 0.30;
    rr(ctx, x + 10, ay, w - 20, ah, 10);
    const ag = ctx.createLinearGradient(x, ay, x, ay + ah);
    ag.addColorStop(0, def.arch === 'lantern' ? '#7a4a12' : def.arch === 'reef' ? '#14604c' : '#14608c');
    ag.addColorStop(1, '#06121e');
    ctx.fillStyle = ag; ctx.fill();
    ctx.save();
    rr(ctx, x + 10, ay, w - 20, ah, 10); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      for (let px = 0; px <= w - 20; px += 8) {
        const py = ay + ah - 12 - i * 13 + Math.sin((px + i * 30) / 22) * 4;
        if (px === 0) ctx.moveTo(x + 10 + px, py); else ctx.lineTo(x + 10 + px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
    ctx.font = Math.floor(ah * 0.62) + 'px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(def.glyph, x + w / 2, ay + ah / 2 - 2);
    // tide badge
    if (def.tide) {
      const tx = x + w - 34, ty = ay + 16;
      rr(ctx, tx - 30, ty - 13, 60, 26, 13);
      ctx.fillStyle = boosted ? '#ffd166' : 'rgba(4,18,30,0.85)'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = boosted ? '#fff3c4' : arch.edge; ctx.stroke();
      label(ctx, TB.tideArrow(def.tide) + ' ' + def.tide.toUpperCase(), tx, ty + 1, 14, boosted ? '#3a2400' : '#cfe8f5', 'center', 900);
    }
    // type + rarity line
    const typeY = ay + ah + 15;
    label(ctx, arch.name + ' ' + def.type.toUpperCase(), x + 12, typeY, 13, arch.edge, 'left', 800);
    ctx.beginPath(); ctx.arc(x + w - 18, typeY, 7, 0, Math.PI * 2);
    ctx.fillStyle = RARITY[def.rarity]; ctx.fill();
    // rules text with boosted numbers in gold
    const segments = TB.cardTextSegments(inst, S);
    drawSegments(ctx, segments, x + 12, typeY + 22, w - 24, h < 230 ? 15 : 16, h < 230 ? 19 : 20);
    ctx.restore();
  }

  // Wrap coloured segments into lines and draw them.
  function drawSegments(ctx, segments, x, y, maxWidth, size, lineHeight) {
    ctx.font = '600 ' + size + 'px "Segoe UI", system-ui, sans-serif';
    const words = [];
    for (const seg of segments) {
      for (const part of seg.text.split(/(\s+)/)) {
        if (part) words.push({ text: part, hot: seg.hot });
      }
    }
    let cx = x, cy = y;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    for (const word of words) {
      ctx.font = (word.hot ? '900 ' : '600 ') + (word.hot ? size + 3 : size) + 'px "Segoe UI", system-ui, sans-serif';
      const ww = ctx.measureText(word.text).width;
      ctx.font = '600 ' + size + 'px "Segoe UI", system-ui, sans-serif';
      if (cx + ww > x + maxWidth && word.text.trim()) { cx = x; cy += lineHeight; }
      if (word.text.trim()) {
        ctx.font = (word.hot ? '900 ' : '600 ') + (word.hot ? size + 3 : size) + 'px "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = word.hot ? '#ffd166' : '#eaf4fb';
        ctx.fillText(word.text, cx, cy);
        ctx.font = '600 ' + size + 'px "Segoe UI", system-ui, sans-serif';
      }
      cx += ww;
    }
    return cy;
  }

  function drawButton(ctx, x, y, w, h, text, opts) {
    opts = opts || {};
    rr(ctx, x, y, w, h, 14);
    ctx.fillStyle = opts.color || '#14608c'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = opts.edge || '#7fd4f0'; ctx.stroke();
    label(ctx, text, x + w / 2, y + h / 2 + 1, opts.size || 22, opts.textColor || '#ffffff', 'center', 900);
    if (opts.action) hit(x, y, w, h, opts.action, opts.data);
  }

  TB.ARCH_COLORS = ARCH;
  TB.rr = rr;
  TB.hit = hit;
  TB.label = label;
  TB.wrap = wrap;
  TB.drawCard = drawCard;
  TB.drawButton = drawButton;
})();
