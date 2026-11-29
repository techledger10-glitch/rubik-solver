# Rubik's Cube solver — make.fun bounty

[![make.fun bounty](https://make.fun/badge/rubiks-cube-solver-01-run-20261129.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/techledger10-glitch/rubik-solver/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/techledger10-glitch/rubik-solver/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129)

One program that solves every cube of a drawn set, written for
[make.fun](https://make.fun)'s *Build the best Rubik's Cube solver* bounty
($175 in USDC over 50 places, 29 November 2026).

## What it does

`main.ts` reads each instance's `cube.txt` (a 54-letter Kociemba facelet string),
solves it, and writes the move string to `solution.txt` in the half-turn metric.

The solver is a two-phase search:

1. **Phase 1** walks the three coordinates that describe the distance to the
   subgroup where corners are oriented, edges are oriented and the four slice
   edges sit in the slice: the corner twist (2,187 states), the edge flip
   (2,048) and the slice (495). Two exact pruning tables — twist × slice and
   flip × slice — give the distance left from any state, so the walk only
   follows branches that can still fit the length it is aiming at.
2. **Phase 2** solves inside that subgroup with the ten moves that keep it
   there (U, D and the half turns of R, F, L, B), pruned by two more exact
   tables: corner permutation × slice permutation and UD-edge permutation ×
   slice permutation (40,320 × 24 states each).

The program takes a seed solution at a short total, then walks every phase-1
path again with the bound one move under the best so far, and finishes with
passes that aim below it. Each cube is solved twice — as it is and inverted —
and the shorter answer is kept, because the two-phase split is not symmetric
under inversion. It spends a fixed number of nodes on each cube and never reads
the clock, so two runs write the same bytes: the bounty executes every entry
twice and compares them.

## Run it

Node 22.18 or later runs the TypeScript as it is:

```sh
MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

`/input` and `/output` are the defaults inside the bounty's sandbox.

## Result on the practice set

Ten cubes, scramble lengths 16 to 18 (par 14 to 16):

| instance | moves | par |
| --- | --- | --- |
| i001 | 16 | 14 |
| i002 | 20 | 15 |
| i003 | 18 | 14 |
| i004 | 21 | 14 |
| i005 | 19 | 16 |
| i006 | 20 | 14 |
| i007 | 20 | 14 |
| i008 | 19 | 15 |
| i009 | 20 | 16 |
| i010 | 20 | 15 |

Mean score on the practice set: **671,393** of 1,000,000, against the house
baseline's 564,967 (its two-phase 1.0.0 at its first solution of at most 22
moves). Every instance is answered, so the gate passes.

The repository is about 23 KB, far under the 1 MiB limit, and the tables are
built at run time in under a second, so nothing large is committed.

## Layout

- `main.ts` — reads the set, solves each cube, writes the answers.
- `src/cube.mjs` — the cubie model; the 18 face turns are derived from the
  geometry of the cube, not typed in.
- `src/tables.mjs` — the coordinates, move tables and exact pruning tables.
- `src/search.mjs` — the two-phase search and its node budget.

## Licence

MIT. See `LICENSE`.
