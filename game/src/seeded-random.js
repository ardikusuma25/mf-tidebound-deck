// seeded-random.js — deterministic RNG (mulberry32) so ?seed=N replays a run.
(function () {
  'use strict';
  window.TB = window.TB || {};

  // makeRng(seed) returns a function rng() -> [0,1) with helpers attached.
  function makeRng(seed) {
    let a = (seed >>> 0) || 0x9e3779b9;
    function rng() {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    rng.int = function (lo, hi) { return lo + Math.floor(rng() * (hi - lo + 1)); };
    rng.chance = function (p) { return rng() < p; };
    rng.pick = function (arr) { return arr[Math.floor(rng() * arr.length)]; };
    rng.shuffle = function (arr) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
      }
      return arr;
    };
    // Weighted pick from [[value, weight], ...].
    rng.weighted = function (pairs) {
      let total = 0;
      for (const p of pairs) total += p[1];
      let roll = rng() * total;
      for (const p of pairs) { roll -= p[1]; if (roll <= 0) return p[0]; }
      return pairs[pairs.length - 1][0];
    };
    return rng;
  }

  // Stable hash for procedural art details (stars, island shapes).
  function hash2(x, y) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  TB.makeRng = makeRng;
  TB.hash2 = hash2;
})();
