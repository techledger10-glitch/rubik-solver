// The two-phase search: a phase-1 depth-first walk to the subgroup where corners are oriented,
// edges are oriented and the four slice edges sit in the slice, then a phase-2 walk inside that
// subgroup. It aims at a short total first and works down, spending a fixed number of nodes so two
// runs of the program answer the same. The cube is solved twice, once as it is and once inverted,
// and the shorter answer is kept: the two-phase split is not symmetric under inversion, so the two
// views reach different solutions for the same budget.
import { copyCube, invert, INVERSE, turnInPlace } from './cube.mjs';
import {
  T, h1, h2, twistOf, flipOf, sliceOf, cornerPermOf, edge8PermOf, slicePermOf, PHASE2_MOVES,
} from './tables.mjs';

const faceOf = (m) => (m / 3) | 0;
const OPPOSITE = [3, 4, 5, 0, 1, 2];
const MAX_D1 = 12;

export function solveOne(startCube, budget) {
  let nodesLeft = budget;
  let cur = copyCube(startCube);
  const path = [];
  let found = null;
  let bestLen = 0;

  function phase2(c, limit, out) {
    const cp0 = cornerPermOf(c.cp), e80 = edge8PermOf(c.ep), sp0 = slicePermOf(c.ep);
    const seq = [];
    const dfs = (cp, e8, sp, depth, lastFace) => {
      if (nodesLeft <= 0) return false;
      nodesLeft--;
      if (cp === 0 && e8 === 0 && sp === 0) return true;
      if (depth + h2(cp, e8, sp) > limit) return false;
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

  function phase1(tw, fl, sl, depth, lastFace, limit1, total) {
    if (nodesLeft <= 0) return false;
    nodesLeft--;
    if (depth > 0 && tw === 0 && fl === 0 && sl === 0) {
      const lf = faceOf(path[path.length - 1]);
      if (lf !== 0 && lf !== 3) {
        const cp = cornerPermOf(cur.cp), e8 = edge8PermOf(cur.ep), sp = slicePermOf(cur.ep);
        const cap = bestLen > 0 ? bestLen - 1 : total;
        if (depth + h2(cp, e8, sp) <= cap) {
          const out = [];
          if (phase2(cur, cap - depth, out)) {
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
      turnInPlace(cur, m);
      if (phase1(ntw, nfl, nsl, depth + 1, f, limit1, total)) return true;
      turnInPlace(cur, INVERSE[m]);
      path.pop();
      if (nodesLeft <= 0) return false;
    }
    return false;
  }

  const tw0 = twistOf(startCube.co), fl0 = flipOf(startCube.eo), sl0 = sliceOf(startCube.ep);
  const lb = h1(tw0, fl0, sl0);
  let best = null;

  // 1. A seed at a short total: one pass at 21, then 22 and 23 only if that found nothing.
  for (let total = 21; total <= 23 && best === null; total++) {
    cur = copyCube(startCube);
    const cap = Math.max(50000, Math.floor(budget / 4));
    const save = nodesLeft;
    nodesLeft = Math.min(nodesLeft, cap);
    found = null;
    if (lb === 0) {
      const out = [];
      if (phase2(cur, total, out)) found = out;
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

  // 1b. One walk over every phase-1 path with the bound one move under the best so far, so the
  // rest of the budget tightens the answer instead of repeating the passes above.
  if (best !== null && nodesLeft > 0) {
    bestLen = best.length;
    for (let d1 = 1; d1 <= MAX_D1 && nodesLeft > 0; d1++) {
      const limit1 = Math.min(d1, bestLen - 1);
      if (limit1 < 1) break;
      cur = copyCube(startCube);
      path.length = 0;
      found = null;
      phase1(tw0, fl0, sl0, 0, -1, limit1, 0);
      if (found !== null && found.length < best.length) best = found;
    }
  }

  // 1c. Whatever the walk left: aim at one move under the best and work down, which reaches
  // different phase-1 paths than the walk did.
  if (best !== null && nodesLeft > 0) {
    for (let total = best.length - 1; total >= Math.max(lb, 1) && nodesLeft > 0; total--) {
      cur = copyCube(startCube);
      const cap = Math.max(50000, Math.floor(nodesLeft / 2));
      const save = nodesLeft;
      nodesLeft = Math.min(nodesLeft, cap);
      found = null;
      if (lb === 0) {
        const out = [];
        if (phase2(cur, total, out)) found = out;
      }
      for (let d1 = 1; d1 <= Math.min(MAX_D1, total) && found === null; d1++) {
        path.length = 0;
        if (phase1(tw0, fl0, sl0, 0, -1, d1, total)) break;
        if (nodesLeft <= 0) break;
      }
      nodesLeft = save - (Math.min(save, cap) - Math.max(0, nodesLeft));
      if (found !== null && found.length < best.length) best = found;
      if (nodesLeft <= 0) break;
    }
  }

  // 2. Nothing within budget at a short length: take any solution at all, which the plain walk
  // always finds, so the answer is never empty.
  if (best === null) {
    cur = copyCube(startCube);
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

export function solve(cube, budget) {
  const forward = solveOne(cube, Math.floor(budget / 2));
  const backward = solveOne(invert(cube), budget - Math.floor(budget / 2));
  const mapped = backward === null ? null : backward.slice().reverse().map((m) => INVERSE[m]);
  if (forward === null) return mapped;
  if (mapped === null) return forward;
  return mapped.length < forward.length ? mapped : forward;
}
