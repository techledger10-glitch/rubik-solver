// The move tables and pruning tables the two-phase search runs on.
//
// Phase 1 tracks the corner twist (2187), the edge flip (2048) and the slice (495: where the four
// FR FL BL BR edges sit). Phase 2 tracks the corner permutation (40320), the permutation of the
// eight UD edges (40320) and the permutation of the four slice edges (24). The pruning tables are
// the exact distance in each pair of coordinates, so they bound the moves left from any state.
import { MOVES, solvedCube, turn, FACES } from './cube.mjs';

const N_TWIST = 2187, N_FLIP = 2048, N_SLICE = 495, N_PERM = 40320, N_SPERM = 24;
export const PHASE2_MOVES = [0, 1, 2, 9, 10, 11, 4, 13, 7, 16]; // U U2 U' D D2 D' R2 F2 L2 B2

// ---- coordinates -----------------------------------------------------------
export function twistOf(co) {
  let t = 0;
  for (let i = 0; i < 7; i++) t = t * 3 + co[i];
  return t;
}
export function flipOf(eo) {
  let f = 0;
  for (let i = 0; i < 11; i++) f = f * 2 + eo[i];
  return f;
}

// The 495 four-subsets of the twelve edge positions, in lexicographic order.
// Index 0 is the solved slice, the four slice edges at positions 8 to 11.
const SOLVED_SLICE_MASK = (1 << 8) | (1 << 9) | (1 << 10) | (1 << 11);
const MASKS = [SOLVED_SLICE_MASK];
for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) for (let c = b + 1; c < 12; c++) for (let d = c + 1; d < 12; d++) {
  const m = (1 << a) | (1 << b) | (1 << c) | (1 << d);
  if (m !== SOLVED_SLICE_MASK) MASKS.push(m);
}
const MASK_TO_SLICE = new Int16Array(4096).fill(-1);
MASKS.forEach((m, i) => { MASK_TO_SLICE[m] = i; });

export function sliceOf(ep) {
  let mask = 0;
  for (let i = 0; i < 12; i++) if (ep[i] >= 8) mask |= 1 << i;
  return MASK_TO_SLICE[mask];
}

const FACT = [1, 1, 2, 6, 24, 120, 720, 5040, 40320];
export function rankPerm(p, n) {
  let r = 0;
  for (let i = 0; i < n; i++) {
    let c = 0;
    for (let j = i + 1; j < n; j++) if (p[j] < p[i]) c++;
    r += c * FACT[n - 1 - i];
  }
  return r;
}
export function unrankPerm(r, n) {
  const avail = [];
  for (let i = 0; i < n; i++) avail.push(i);
  const out = [];
  for (let i = 0; i < n; i++) {
    const f = FACT[n - 1 - i];
    const k = Math.floor(r / f);
    r -= k * f;
    out.push(avail[k]);
    avail.splice(k, 1);
  }
  return out;
}
export const cornerPermOf = (cp) => rankPerm(cp, 8);
export const edge8PermOf = (ep) => rankPerm(ep.slice(0, 8), 8);
export const slicePermOf = (ep) => rankPerm([ep[8] - 8, ep[9] - 8, ep[10] - 8, ep[11] - 8], 4);

// ---- coordinate states -----------------------------------------------------
function cubeOfTwist(t) {
  const c = solvedCube();
  let sum = 0;
  for (let i = 6; i >= 0; i--) { c.co[i] = t % 3; sum += c.co[i]; t = (t / 3) | 0; }
  c.co[7] = (3 - (sum % 3)) % 3;
  return c;
}
function cubeOfFlip(f) {
  const c = solvedCube();
  let sum = 0;
  for (let i = 10; i >= 0; i--) { c.eo[i] = f % 2; sum += c.eo[i]; f = (f / 2) | 0; }
  c.eo[11] = sum % 2;
  return c;
}
function cubeOfSlice(s) {
  const c = solvedCube();
  const mask = MASKS[s];
  const where = [];
  for (let i = 0; i < 12; i++) if (mask & (1 << i)) where.push(i);
  let e = 8;
  for (const pos of where) c.ep[pos] = e++;
  let k = 0;
  for (let i = 0; i < 12; i++) if (!(mask & (1 << i))) c.ep[i] = k++;
  return c;
}
function cubeOfCornerPerm(p) {
  const c = solvedCube();
  c.cp = unrankPerm(p, 8);
  return c;
}
function cubeOfEdge8Perm(p) {
  const c = solvedCube();
  c.ep = unrankPerm(p, 8).concat([8, 9, 10, 11]);
  return c;
}
function cubeOfSlicePerm(p) {
  const c = solvedCube();
  c.ep = [0, 1, 2, 3, 4, 5, 6, 7].concat(unrankPerm(p, 4).map((x) => x + 8));
  return c;
}

// ---- move tables -----------------------------------------------------------
const copyCube = (c) => ({ cp: c.cp.slice(), co: c.co.slice(), ep: c.ep.slice(), eo: c.eo.slice() });

function buildMoveTable(size, cubeOf, coordOf, moves) {
  const table = new Uint16Array(size * moves.length);
  for (let i = 0; i < size; i++) {
    const c = cubeOf(i);
    for (let m = 0; m < moves.length; m++) {
      const d = turn(copyCube(c), moves[m]);
      table[i * moves.length + m] = coordOf(d);
    }
  }
  return table;
}

const ALL18 = Array.from({ length: 18 }, (_, i) => i);

export const T = {
  twistMove: buildMoveTable(N_TWIST, cubeOfTwist, (c) => twistOf(c.co), ALL18),
  flipMove: buildMoveTable(N_FLIP, cubeOfFlip, (c) => flipOf(c.eo), ALL18),
  sliceMove: buildMoveTable(N_SLICE, cubeOfSlice, (c) => sliceOf(c.ep), ALL18),
  cornerMove: buildMoveTable(N_PERM, cubeOfCornerPerm, (c) => cornerPermOf(c.cp), ALL18),
  edge8Move: buildMoveTable(N_PERM, cubeOfEdge8Perm, (c) => edge8PermOf(c.ep), ALL18),
  slicePermMove: buildMoveTable(N_SPERM, cubeOfSlicePerm, (c) => slicePermOf(c.ep), ALL18),
};

// ---- pruning tables --------------------------------------------------------
function bfs(size, edges, moveTable, moves) {
  const dist = new Uint8Array(size).fill(255);
  dist[0] = 0;
  let frontier = new Int32Array(size);
  let n = 1;
  frontier[0] = 0;
  for (let d = 0; n > 0; d++) {
    const next = new Int32Array(size);
    let m2 = 0;
    for (let k = 0; k < n; k++) {
      const s = frontier[k];
      for (let i = 0; i < moves.length; i++) {
        const t = edges(s, i);
        if (dist[t] === 255) { dist[t] = d + 1; next[m2++] = t; }
      }
    }
    frontier = next;
    n = m2;
  }
  return dist;
}

// twist x slice and flip x slice: 2187*495 and 2048*495 states.
const P1_TWIST_SLICE = (() => {
  const dist = new Uint8Array(N_TWIST * N_SLICE).fill(255);
  dist[0] = 0;
  const queue = new Int32Array(N_TWIST * N_SLICE);
  let head = 0, tail = 1;
  queue[0] = 0;
  while (head < tail) {
    const s = queue[head++];
    const tw = (s / N_SLICE) | 0;
    const sl = s % N_SLICE;
    const d = dist[s] + 1;
    for (let i = 0; i < 18; i++) {
      const nt = T.twistMove[tw * 18 + i] * N_SLICE + T.sliceMove[sl * 18 + i];
      if (dist[nt] === 255) { dist[nt] = d; queue[tail++] = nt; }
    }
  }
  return dist;
})();

const P1_FLIP_SLICE = (() => {
  const dist = new Uint8Array(N_FLIP * N_SLICE).fill(255);
  dist[0] = 0;
  const queue = new Int32Array(N_FLIP * N_SLICE);
  let head = 0, tail = 1;
  queue[0] = 0;
  while (head < tail) {
    const s = queue[head++];
    const fl = (s / N_SLICE) | 0;
    const sl = s % N_SLICE;
    const d = dist[s] + 1;
    for (let i = 0; i < 18; i++) {
      const nt = T.flipMove[fl * 18 + i] * N_SLICE + T.sliceMove[sl * 18 + i];
      if (dist[nt] === 255) { dist[nt] = d; queue[tail++] = nt; }
    }
  }
  return dist;
})();

const P2_CORNER_SLICE = (() => {
  const dist = new Uint8Array(N_PERM * N_SPERM).fill(255);
  dist[0] = 0;
  const queue = new Int32Array(N_PERM * N_SPERM);
  let head = 0, tail = 1;
  queue[0] = 0;
  while (head < tail) {
    const s = queue[head++];
    const cp = (s / N_SPERM) | 0;
    const sp = s % N_SPERM;
    const d = dist[s] + 1;
    for (let i = 0; i < PHASE2_MOVES.length; i++) {
      const m = PHASE2_MOVES[i];
      const nt = T.cornerMove[cp * 18 + m] * N_SPERM + T.slicePermMove[sp * 18 + m];
      if (dist[nt] === 255) { dist[nt] = d; queue[tail++] = nt; }
    }
  }
  return dist;
})();

const P2_EDGE8_SLICE = (() => {
  const dist = new Uint8Array(N_PERM * N_SPERM).fill(255);
  dist[0] = 0;
  const queue = new Int32Array(N_PERM * N_SPERM);
  let head = 0, tail = 1;
  queue[0] = 0;
  while (head < tail) {
    const s = queue[head++];
    const e8 = (s / N_SPERM) | 0;
    const sp = s % N_SPERM;
    const d = dist[s] + 1;
    for (let i = 0; i < PHASE2_MOVES.length; i++) {
      const m = PHASE2_MOVES[i];
      const nt = T.edge8Move[e8 * 18 + m] * N_SPERM + T.slicePermMove[sp * 18 + m];
      if (dist[nt] === 255) { dist[nt] = d; queue[tail++] = nt; }
    }
  }
  return dist;
})();

export const h1 = (twist, flip, slice) => {
  const a = P1_TWIST_SLICE[twist * N_SLICE + slice];
  const b = P1_FLIP_SLICE[flip * N_SLICE + slice];
  return a > b ? a : b;
};
export const h2 = (cp, e8, sp) => {
  const a = P2_CORNER_SLICE[cp * N_SPERM + sp];
  const b = P2_EDGE8_SLICE[e8 * N_SPERM + sp];
  return a > b ? a : b;
};
