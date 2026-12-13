// render-map.js — the branching island chain: routes, legend, reachable
// islands lit gold, visited path inked, boss waiting at the top.
(function () {
  'use strict';
  const TB = window.TB;

  function nodeXY(node) {
    return {
      x: 150 + node.x * 760,
      y: 724 - node.floor * 40,
    };
  }
  TB.nodeXY = nodeXY;

  function drawMap(ctx, time) {
    const S = TB.S;
    TB.drawBackdrop(ctx, time);
    TB.drawHud(ctx);
    TB.label(ctx, 'THE LANTERN ARCHIPELAGO', 470, 92, 27, '#ffffff', 'center', 900);
    TB.label(ctx, 'Sail to a glowing island. The Monsoon Leviathan waits at the top.', 470, 118, 16, '#cfe8f5', 'center', 600);

    const reachable = TB.reachableNodes(S).map(n => n.id);
    // routes
    for (const row of S.map.floors) {
      for (const node of row) {
        const a = nodeXY(node);
        for (const nextId of node.next) {
          const b = nodeXY(S.map.byId[nextId]);
          const onPath = node.visited && S.map.byId[nextId].visited;
          const canSail = S.nodeId === node.id && reachable.indexOf(nextId) >= 0;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 8, b.x, b.y);
          ctx.lineWidth = onPath || canSail ? 5 : 2.5;
          ctx.strokeStyle = onPath ? '#ffd166' : canSail ? 'rgba(255,209,102,0.85)' : 'rgba(127,212,240,0.4)';
          ctx.setLineDash(onPath || canSail ? [] : [7, 7]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    }
    // start dock
    if (!S.nodeId) {
      TB.label(ctx, '⚓ YOU ARE HERE — choose your first island', 470, 756, 19, '#ffd166', 'center', 900);
    }
    // nodes
    for (const row of S.map.floors) {
      for (const node of row) {
        const p = nodeXY(node);
        const info = TB.NODE_INFO[node.type];
        const isBoss = node.type === 'boss';
        const r = isBoss ? 29 : 18;
        const canSail = reachable.indexOf(node.id) >= 0;
        const pulse = S.frozen ? 0 : Math.sin(time / 280) * 3;
        TB.drawIsland(ctx, p.x, p.y + r * 0.55, r * 1.5, 'rgba(18,58,82,0.95)', 'rgba(29,106,122,0.9)');
        if (canSail) {
          ctx.beginPath(); ctx.arc(p.x, p.y, r + 9 + pulse, 0, Math.PI * 2);
          ctx.lineWidth = 4; ctx.strokeStyle = '#ffd166'; ctx.stroke();
        }
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = node.visited ? '#3a5a74' : '#0a2f4a';
        ctx.fill();
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = info.color;
        ctx.stroke();
        ctx.font = (isBoss ? 30 : 20) + 'px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fff';
        ctx.fillText(info.glyph, p.x, p.y + 2);
        if (S.nodeId === node.id) {
          TB.label(ctx, '🏮 YOU', p.x, p.y - r - 16, 16, '#ffd166', 'center', 900);
        }
        if (isBoss) TB.label(ctx, 'MONSOON LEVIATHAN', p.x + 150, p.y, 19, '#4dd8ff', 'left', 900);
        if (canSail) TB.hit(p.x - r - 8, p.y - r - 8, (r + 8) * 2, (r + 8) * 2, 'node', node.id);
      }
    }
    // floor numbers
    for (let f = 0; f < 15; f++) {
      TB.label(ctx, String(f + 1), 96, 724 - f * 40, 15, 'rgba(207,232,245,0.75)', 'center', 800);
    }
    TB.label(ctx, 'ISLAND', 96, 96, 13, 'rgba(207,232,245,0.75)', 'center', 800);

    // legend + run summary panel
    TB.rr(ctx, 985, 150, 270, 430, 18);
    ctx.fillStyle = 'rgba(4,18,30,0.9)'; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#38c8f0'; ctx.stroke();
    TB.label(ctx, 'LEGEND', 1120, 182, 22, '#ffd166', 'center', 900);
    const types = ['fight', 'elite', 'rest', 'shop', 'event', 'boss'];
    types.forEach((type, i) => {
      const info = TB.NODE_INFO[type];
      const y = 224 + i * 42;
      ctx.beginPath(); ctx.arc(1022, y, 17, 0, Math.PI * 2);
      ctx.fillStyle = '#0a2f4a'; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = info.color; ctx.stroke();
      ctx.font = '17px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff';
      ctx.fillText(info.glyph, 1022, y + 1);
      TB.label(ctx, info.label, 1052, y, 16, '#eaf4fb', 'left', 700);
    });
    TB.label(ctx, 'Deck: ' + S.deck.length + ' cards', 1120, 492, 18, '#cfe8f5', 'center', 800);
    TB.label(ctx, 'Relics: ' + S.relics.length + ' · Kills: ' + S.stats.kills, 1120, 522, 18, '#cfe8f5', 'center', 800);
    TB.label(ctx, 'Seed ' + S.seed, 1120, 552, 15, 'rgba(207,232,245,0.7)', 'center', 600);
  }

  TB.drawMap = drawMap;
})();
