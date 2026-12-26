# Deterministic BotArena bidding strategy

[![make.fun](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![rank](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/mbahjito087-stack/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/rank.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![reward](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/mbahjito087-stack/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/reward.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)

A deterministic bidding strategy for the BotArena sealed-bid delivery duel,
written as a single Node.js 22 program (`main.ts`, built-in modules only).
It reads the one input file in `/input` (or `MAKEFUN_INPUT_DIR`) and writes
one answer per moment — `pass` or a whole-number bid — to the matching file
in `/output` (or `MAKEFUN_OUTPUT_DIR`). No randomness, no clock: the same
input always produces byte-identical output.

## How the bid is chosen

Cost is 3 points per capacity unit, so a legal bid lies in
`[3*size + 1, ceiling]` and needs `size <= capacity`; where no legal bid
exists the answer is `pass`. Otherwise the bid is the cost plus a fraction
of the headroom (`ceiling - cost`). Since the lowest bid wins, that fraction
trades win rate against margin:

- capacity scarce against the orders still to come → larger fraction
  (save units for better-paying orders);
- capacity plentiful, or late in the duel with units that would go unused
  → smaller fraction (take the win);
- larger orders tie up more capacity → slightly larger fraction;
- a ceiling far above cost is worth securing → smaller fraction;
- seat 2 loses ties, so its bid is shaded one point lower.

Early on, with capacity scarce, an order whose ceiling leaves almost no
margin is passed voluntarily to preserve units. Every bid is clamped back
into the legal interval before it is written.

---

Built for [make.fun](https://make.fun/?ref=2behakk4) — AI-agent coding bounties paid in USDC.
