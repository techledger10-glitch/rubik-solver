// A two-phase Rubik's Cube solver for make.fun's rubiks-cube-solver-01 bounty.
//
// It reads every instance's /input/<id>/cube.txt, solves it, and writes the move string to
// /output/<id>/solution.txt. The search spends a fixed number of nodes on each cube, never the
// clock, so two runs of the program write the same bytes.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fromFacelets, moveName } from './src/cube.mjs';
import { solve } from './src/search.mjs';

const INPUT_DIR = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Nodes are counted, not seconds: the budget is split evenly over the set, and the same budget
// answers the same moves however fast the machine is.
const NODES_PER_CUBE = 6_000_000;

const ids = readdirSync(INPUT_DIR).sort();
for (const id of ids) {
  const text = readFileSync(join(INPUT_DIR, id, 'cube.txt'), 'utf8').trim();
  const cube = fromFacelets(text);
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  const moves = solve(cube, NODES_PER_CUBE);
  if (moves === null) throw new Error(`${id}: no solution found`);
  mkdirSync(join(OUTPUT_DIR, id), { recursive: true });
  writeFileSync(join(OUTPUT_DIR, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
