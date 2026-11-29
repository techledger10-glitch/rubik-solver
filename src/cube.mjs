// The 3x3x3 cubie model. Corners URF UFL ULB UBR DFR DLF DBL DRB, edges UR UF UL UB DR DF DL DB
// FR FL BL BR, and the 18 face turns derived from the geometry of the cube.
export const FACES = 'URFDLB';

// Facelet positions and normals: x right, y up, z front, in Kociemba's facelet order.
const POS = [], NRM = [];
const push = (x, y, z, nx, ny, nz) => { POS.push([x, y, z]); NRM.push([nx, ny, nz]); };
for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) push(c - 1, 1, r - 1, 0, 1, 0);   // U
for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) push(1, 1 - r, 1 - c, 1, 0, 0);   // R
for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) push(c - 1, 1 - r, 1, 0, 0, 1);   // F
for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) push(c - 1, -1, 1 - r, 0, -1, 0); // D
for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) push(-1, 1 - r, c - 1, -1, 0, 0); // L
for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) push(1 - c, 1 - r, -1, 0, 0, -1); // B

const key = (p, q) => p.join(',') + '|' + q.join(',');
const INDEX = new Map();
for (let i = 0; i < 54; i++) INDEX.set(key(POS[i], NRM[i]), i);

// A quarter turn clockwise seen from outside the face, as a facelet permutation: the sticker at
// facelet j moves to facelet perm[j].
function facePerm(f) {
  const n = NRM[9 * f + 4];
  const rot = (v) => {
    const [x, y, z] = v;
    if (n[1] !== 0) return [n[1] > 0 ? -z : z, y, n[1] > 0 ? x : -x];
    if (n[0] !== 0) return [x, n[0] > 0 ? z : -z, n[0] > 0 ? -y : y];
    return [n[2] > 0 ? y : -y, n[2] > 0 ? -x : x, z];
  };
  const axis = n[0] !== 0 ? 0 : n[1] !== 0 ? 1 : 2;
  const side = n[axis];
  const perm = new Array(54);
  for (let j = 0; j < 54; j++) {
    if (POS[j][axis] !== side) { perm[j] = j; continue; }
    const dest = INDEX.get(key(rot(POS[j]), rot(NRM[j])));
    if (dest === undefined) throw new Error('bad geometry at facelet ' + j);
    perm[j] = dest;
  }
  return perm;
}
const PERMS = [0, 1, 2, 3, 4, 5].map(facePerm);

export const SOLVED_FACELETS = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';

export function applyPerm(perm, s) {
  const out = new Array(54);
  for (let j = 0; j < 54; j++) out[perm[j]] = s[j];
  return out.join('');
}

const CORNER_FACELET = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
];
const EDGE_FACELET = [
  [5, 10], [7, 19], [3, 37], [1, 46], [32, 16], [28, 25], [30, 43], [34, 52],
  [23, 12], [21, 41], [50, 39], [48, 14],
];
const CORNER_COLOR = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_COLOR = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];

export function solvedCube() {
  return {
    cp: [0, 1, 2, 3, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  };
}

export function fromFacelets(s) {
  if (typeof s !== 'string' || !/^[URFDLB]{54}$/.test(s)) return null;
  for (let i = 0; i < 6; i++) if (s[9 * i + 4] !== FACES[i]) return null;
  const c = solvedCube();
  const seenC = new Set();
  for (let i = 0; i < 8; i++) {
    let ori = 0;
    while (ori < 3 && s[CORNER_FACELET[i][ori]] !== 'U' && s[CORNER_FACELET[i][ori]] !== 'D') ori++;
    if (ori === 3) return null;
    const a = s[CORNER_FACELET[i][(ori + 1) % 3]];
    const b = s[CORNER_FACELET[i][(ori + 2) % 3]];
    const j = CORNER_COLOR.indexOf(s[CORNER_FACELET[i][ori]] + a + b);
    if (j < 0 || seenC.has(j)) return null;
    seenC.add(j);
    c.cp[i] = j;
    c.co[i] = ori;
  }
  const seenE = new Set();
  for (let i = 0; i < 12; i++) {
    const a = s[EDGE_FACELET[i][0]];
    const b = s[EDGE_FACELET[i][1]];
    let j = EDGE_COLOR.indexOf(a + b);
    let o = 0;
    if (j < 0) { j = EDGE_COLOR.indexOf(b + a); o = 1; }
    if (j < 0 || seenE.has(j)) return null;
    seenE.add(j);
    c.ep[i] = j;
    c.eo[i] = o;
  }
  return c;
}

export function toFacelets(c) {
  const out = new Array(54);
  for (let i = 0; i < 6; i++) out[9 * i + 4] = FACES[i];
  for (let i = 0; i < 8; i++) for (let n = 0; n < 3; n++) out[CORNER_FACELET[i][(n + c.co[i]) % 3]] = CORNER_COLOR[c.cp[i]][n];
  for (let i = 0; i < 12; i++) for (let n = 0; n < 2; n++) out[EDGE_FACELET[i][(n + c.eo[i]) % 2]] = EDGE_COLOR[c.ep[i]][n];
  return out.join('');
}

/** Move m = face x 3 + power (0 quarter, 1 half, 2 counter-quarter), in cubie form. */
export const MOVES = [];
for (let f = 0; f < 6; f++) {
  let s = SOLVED_FACELETS;
  for (let k = 0; k < 3; k++) {
    s = applyPerm(PERMS[f], s);
    MOVES.push(fromFacelets(s));
  }
}

export const moveName = (m) => FACES[(m / 3) | 0] + ['', '2', "'"][m % 3];

export function turn(c, m) {
  const mv = MOVES[m];
  const cp = new Array(8);
  const co = new Array(8);
  for (let i = 0; i < 8; i++) { cp[i] = c.cp[mv.cp[i]]; co[i] = (c.co[mv.cp[i]] + mv.co[i]) % 3; }
  const ep = new Array(12);
  const eo = new Array(12);
  for (let i = 0; i < 12; i++) { ep[i] = c.ep[mv.ep[i]]; eo[i] = (c.eo[mv.ep[i]] + mv.eo[i]) % 2; }
  c.cp = cp; c.co = co; c.ep = ep; c.eo = eo;
  return c;
}

export function isSolved(c) {
  for (let i = 0; i < 8; i++) if (c.cp[i] !== i || c.co[i] !== 0) return false;
  for (let i = 0; i < 12; i++) if (c.ep[i] !== i || c.eo[i] !== 0) return false;
  return true;
}

// Turning in place, with scratch buffers, for the search's hot loop.
const SCRATCH = { cp: new Array(8), co: new Array(8), ep: new Array(12), eo: new Array(12) };
export function turnInPlace(c, m) {
  const mv = MOVES[m];
  const scp = SCRATCH.cp, sco = SCRATCH.co, sep = SCRATCH.ep, seo = SCRATCH.eo;
  for (let i = 0; i < 8; i++) { scp[i] = c.cp[mv.cp[i]]; sco[i] = (c.co[mv.cp[i]] + mv.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { sep[i] = c.ep[mv.ep[i]]; seo[i] = (c.eo[mv.ep[i]] + mv.eo[i]) % 2; }
  for (let i = 0; i < 8; i++) { c.cp[i] = scp[i]; c.co[i] = sco[i]; }
  for (let i = 0; i < 12; i++) { c.ep[i] = sep[i]; c.eo[i] = seo[i]; }
}

/** The inverse move of m: the same face, the other way. */
export const INVERSE = Array.from({ length: 18 }, (_, m) => (m - (m % 3)) + (m % 3 === 0 ? 2 : m % 3 === 1 ? 1 : 0));

/** The cube's inverse in the group: the state a cube is in when the cube's moves, undone, are done. */
export function invert(c) {
  const out = solvedCube();
  for (let i = 0; i < 8; i++) { out.cp[c.cp[i]] = i; out.co[c.cp[i]] = (3 - c.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { out.ep[c.ep[i]] = i; out.eo[c.ep[i]] = c.eo[i]; }
  return out;
}

export function copyCube(c) {
  return { cp: c.cp.slice(), co: c.co.slice(), ep: c.ep.slice(), eo: c.eo.slice() };
}
