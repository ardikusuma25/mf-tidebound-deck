// island-map.js — the branching chain of 15 floating islands.
// Risk is visible up front: every node's type is shown before you sail,
// routes are drawn, and the Monsoon Leviathan waits at the top.
(function () {
  'use strict';
  const TB = window.TB;

  const FLOORS = 15;
  const NODE_INFO = {
    fight: { glyph: '⚔', label: 'Fight', color: '#ff8fa3' },
    elite: { glyph: '💀', label: 'Elite — relic', color: '#d98cff' },
    rest: { glyph: '🔥', label: 'Rest — heal / upgrade', color: '#ffb35c' },
    shop: { glyph: '🪙', label: 'Shop', color: '#ffd166' },
    event: { glyph: '?', label: 'Mystery event', color: '#7fd4c1' },
    boss: { glyph: '🐉', label: 'Boss — Leviathan', color: '#4dd8ff' },
  };

  function generateMap(rng) {
    const floors = [];
    for (let f = 0; f < FLOORS; f++) {
      let count;
      if (f === FLOORS - 1) count = 1;            // boss island
      else if (f === FLOORS - 2) count = 2;       // rest before the boss
      else count = rng.int(3, 4);
      const row = [];
      for (let c = 0; c < count; c++) {
        row.push({
          id: f + '-' + c, floor: f, col: c,
          // x in 0..1 across the chain, y by floor; jittered for an organic chain
          x: count === 1 ? 0.5 : 0.14 + (0.72 * c) / (count - 1) + (rng() - 0.5) * 0.05,
          type: 'fight', next: [], visited: false,
        });
      }
      floors.push(row);
    }
    // Node types by floor band, so early islands teach and late ones threaten.
    for (let f = 0; f < FLOORS - 1; f++) {
      for (const node of floors[f]) {
        if (f === 0) node.type = 'fight';
        else if (f === FLOORS - 2) node.type = 'rest';
        else if (f === 7 && node.col === 1) node.type = 'shop';
        else {
          node.type = rng.weighted([
            ['fight', 52], ['elite', f >= 4 ? 13 : 0], ['rest', 12],
            ['shop', f >= 3 ? 10 : 0], ['event', 13],
          ]);
        }
      }
    }
    floors[FLOORS - 1][0].type = 'boss';
    // Routes: each node sails to the 1-2 nearest islands on the next floor,
    // then guarantee every next-floor island has at least one incoming route.
    for (let f = 0; f < FLOORS - 1; f++) {
      const here = floors[f], above = floors[f + 1];
      for (const node of here) {
        const sorted = above.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
        node.next.push(sorted[0].id);
        if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
      }
      for (const target of above) {
        if (!here.some(n => n.next.indexOf(target.id) >= 0)) {
          const nearest = here.slice().sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
          nearest.next.push(target.id);
        }
      }
    }
    const byId = {};
    for (const row of floors) for (const n of row) byId[n.id] = n;
    return { floors: floors, byId: byId };
  }

  // Islands the keeper can sail to right now.
  function reachableNodes(state) {
    if (!state.nodeId) return state.map.floors[0].slice();
    const cur = state.map.byId[state.nodeId];
    return cur.next.map(id => state.map.byId[id]);
  }

  TB.MAP_FLOORS = FLOORS;
  TB.NODE_INFO = NODE_INFO;
  TB.generateMap = generateMap;
  TB.reachableNodes = reachableNodes;
})();
