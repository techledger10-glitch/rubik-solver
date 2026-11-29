// The two-phase search: a phase-1 depth-first walk that reaches the subgroup where corners are
// oriented, edges are oriented and the four slice edges sit in the slice, then a phase-2 walk
// inside that subgroup. It first takes any solution, then tries to shorten it, one total length at
// a time, spending a fixed number of nodes so two runs of the program answer the same.
import { turn } from './cube.mjs';
import {
  T, h1, h2, twistOf, flipOf, sliceOf, cornerPermOf, edge8PermOf, slicePermOf, PHASE2_MOVES,
} from './tables.mjs';

const faceOf = (m) => (m / 3) | 0;
const OPPOSITE = [3, 4, 5, 0, 1, 2];
const MAX_D1 = 12;
const cloneCube = (c) => ({ cp: c.cp.slice(), co: c.co.slice(), ep: c.ep.slice(), eo: c.eo.slice() });

export function solve(cube, budget) {
  let nodesLeft = budget;
  const tw0 = twistOf(cube.co), fl0 = flipOf(cube.eo), sl0 = sliceOf(cube.ep);
  const path = [];
  let found = null;

  function phase2(c, limit, out) {
    const cp0 = cornerPermOf(c.cp), e80 = edge8PermOf(c.ep), sp0 = slicePermOf(c.ep);
    const seq = [];
    const dfs = (cp, e8, sp, depth, lastFace) => {
      if (nodesLeft <= 0) return false;
      nodesLeft--;
      if (cp === 0 && e8 === 0 && sp === 0) return true;
      const h = h2(cp, e8, sp);
      if (depth + h > limit) return false;
      for (let i = 0; i < PHASE2_MOVES.length; i++) {
        const m = PHASE2_MOVES[i];
        const f = faceOf(m);
        if (f === lastFace) continue;
        if (f === OPPOSITE[lastFace] && f < lastFace) continue;
        seq.push(m);
        if (dfs(T.cornerMove[cp * 18 + m], T.edge8Move[e8 * 18 + m], T.slicePermMove[sp * 18 + m], depth + 1, f)) return true;
        seq.pop();
        if (nodesLeft <= 0) return false;
      }
      return false;
    };
    if (!dfs(cp0, e80, sp0, 0, -1)) return false;
    for (const m of seq) out.push(m);
    return true;
  }

  let bestLen = 0; // 0 while no solution is known: pass A uses `total`, pass B the best so far
  function phase1(tw, fl, sl, depth, lastFace, limit1, total) {
    if (nodesLeft <= 0) return false;
    nodesLeft--;
    if (depth > 0 && tw === 0 && fl === 0 && sl === 0) {
      const lf = faceOf(path[path.length - 1]);
      if (lf !== 0 && lf !== 3) {
        const c = cloneCube(cube);
        for (const m of path) turn(c, m);
        const cp = cornerPermOf(c.cp), e8 = edge8PermOf(c.ep), sp = slicePermOf(c.ep);
        const cap = bestLen > 0 ? bestLen - 1 : total;
        if (depth + h2(cp, e8, sp) <= cap) {
          const out = [];
          if (phase2(c, cap - depth, out)) {
            found = path.concat(out);
            if (bestLen > 0) bestLen = found.length;
            return true;
          }
        }
      }
    }
    if (depth === limit1) return false;
    for (let m = 0; m < 18; m++) {
      const f = faceOf(m);
      if (f === lastFace) continue;
      if (f === OPPOSITE[lastFace] && f < lastFace) continue;
      const ntw = T.twistMove[tw * 18 + m];
      const nfl = T.flipMove[fl * 18 + m];
      const nsl = T.sliceMove[sl * 18 + m];
      if (depth + 1 + h1(ntw, nfl, nsl) > limit1) continue;
      path.push(m);
      if (phase1(ntw, nfl, nsl, depth + 1, f, limit1, total)) return true;
      path.pop();
      if (nodesLeft <= 0) return false;
    }
    return false;
  }

  // 1. Aim at a short total first and work down: each pass walks every phase-1 path and asks
  // phase 2 for what is left of that total, so a pass at 21 gives a solution quickly and the
  // passes below it only spend what the budget still has.
  const lb = h1(tw0, fl0, sl0);
  let best = null;
  const passA = budget; // the downward passes get it all; the walk below only runs if they leave any
  nodesLeft = passA;
  for (let total = 21; total >= Math.max(lb, 1); total--) {
    const cap = Math.max(50000, Math.floor(nodesLeft / 3));
    const save = nodesLeft;
    nodesLeft = Math.min(nodesLeft, cap);
    found = null;
    if (lb === 0) {
      const out = [];
      if (phase2(cube, total, out)) { found = out; }
    }
    for (let d1 = 1; d1 <= Math.min(MAX_D1, total) && found === null; d1++) {
      path.length = 0;
      if (phase1(tw0, fl0, sl0, 0, -1, d1, total)) break;
      if (nodesLeft <= 0) break;
    }
    nodesLeft = save - (Math.min(save, cap) - Math.max(0, nodesLeft));
    if (found !== null) best = found;
    if (nodesLeft <= 0) break;
  }
  nodesLeft = Math.max(0, budget - (passA - Math.max(0, nodesLeft)));

  // 2. One walk over every phase-1 path, always asking phase 2 for one move less than the best so
  // far, so the budget after the first pass tightens the answer instead of repeating work.
  if (best !== null) {
    bestLen = best.length;
    for (let d1 = 1; d1 <= MAX_D1 && nodesLeft > 0; d1++) {
      const limit1 = Math.min(d1, bestLen - 1);
      if (limit1 < 1) break;
      path.length = 0;
      found = null;
      phase1(tw0, fl0, sl0, 0, -1, limit1, 0);
      if (found !== null && found.length < best.length) best = found;
    }
  }
  // 3. Nothing within budget at a short length: take any solution at all, which the plain walk
  // always finds, so the answer is never empty.
  if (best === null) {
    nodesLeft = Math.max(nodesLeft, budget);
    found = null;
    for (let d1 = 1; d1 <= MAX_D1 && found === null; d1++) {
      path.length = 0;
      if (phase1(tw0, fl0, sl0, 0, -1, d1, d1 + 18)) break;
    }
    best = found;
  }
  return best;
}
