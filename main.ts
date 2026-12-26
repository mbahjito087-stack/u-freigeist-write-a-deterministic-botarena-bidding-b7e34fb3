// BotArena bidding strategy (deterministic, no randomness, no clock).
//
// How a bid is chosen, from one moment line alone
// (order, size, ceiling, capacity left, seat):
//   * Cost is 3 points per capacity unit, so the cheapest legal bid is
//     3*size + 1 and the dearest is the ceiling. If size exceeds the
//     capacity left, or the ceiling is not above the cost, there is no
//     legal bid and the answer is "pass".
//   * Otherwise the bid sits somewhere inside that legal interval, at
//     cost plus a fraction of the headroom (ceiling - cost). The lowest
//     bid wins, so a small fraction wins more often but earns less per
//     order; a large fraction earns more when it wins but loses more
//     often. The fraction is the whole strategy:
//       - capacity scarce against the orders still to come -> larger
//         fraction (keep units for better-paying orders);
//       - capacity plentiful, or the duel nearly over with units that
//         would otherwise go unused -> smaller fraction (take the win);
//       - a big order ties up more capacity -> slightly larger fraction;
//       - a ceiling far above cost is worth securing -> smaller fraction.
//   * Seat 1 wins equal bids, so from seat 2 the bid is shaded one point
//     lower to win ties instead of losing them.
//   * One voluntary pass: early on, with capacity scarce, an order whose
//     ceiling leaves almost no margin is skipped to save units for
//     better orders; late in a duel even a thin margin is taken, since
//     leftover capacity earns nothing.
//   * The result is always clamped back into [3*size + 1, ceiling], so
//     no adjustment can ever produce an illegal bid.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Moment = {
  order: number;
  size: number;
  ceiling: number;
  capacity: number;
  seat: number;
};

function decide(m: Moment): string {
  const cost = 3 * m.size;
  const floor = cost + 1;
  if (m.size > m.capacity || m.ceiling < floor) return "pass";

  const headroom = m.ceiling - cost; // >= 1 here
  const ordersLeft = 31 - m.order; // including this order, 1..30
  const perOrder = m.capacity / ordersLeft;

  // Selective pass: early in a duel, with capacity already scarce, an
  // order whose ceiling leaves at most one point of headroom per unit
  // is not worth the units it would spend — later orders usually pay
  // better. Late in the duel this flips: unused units earn nothing, so
  // take even a thin margin.
  if (ordersLeft > 8 && perOrder < 0.7 && headroom <= m.size) return "pass";

  // Start in the lower-middle of the interval: winning matters, because
  // an unused capacity unit at the end of a duel earns nothing.
  let frac = 0.38;

  // Scarcity: capacity per remaining order. A fresh bot has 24 units for
  // 30 orders (0.8 per order); well below that, units are precious and
  // the price of spending them rises; well above it, spend freely.
  if (perOrder < 0.4) frac += 0.22;
  else if (perOrder < 0.8) frac += 0.1;
  else if (perOrder > 1.6) frac -= 0.14;
  else if (perOrder > 1.1) frac -= 0.06;

  // Endgame: in the last few orders, capacity that cannot all be spent
  // (more units left than the remaining orders can plausibly take)
  // should be converted into wins at almost any legal price.
  if (ordersLeft <= 5 && m.capacity >= 3 * ordersLeft) frac -= 0.18;
  else if (ordersLeft <= 3 && m.capacity > m.size) frac -= 0.1;

  // Size: a 5-unit order spends a fifth of the starting capacity, so it
  // must pay better per unit than a 1-unit order to be worth taking.
  frac += (m.size - 3) * 0.03;

  // A generous ceiling (large headroom per unit) is the order most worth
  // actually winning, so shade down; a thin ceiling barely above cost is
  // only worth taking at close to that ceiling.
  const headroomPerUnit = headroom / m.size;
  if (headroomPerUnit >= 3) frac -= 0.08;
  else if (headroomPerUnit <= 1) frac += 0.1;

  if (frac < 0.05) frac = 0.05;
  if (frac > 0.9) frac = 0.9;

  let bid = cost + Math.max(1, Math.round(headroom * frac));

  // Seat 2 loses ties, so bid one point under the seat-1 price.
  if (m.seat === 2) bid -= 1;

  if (bid < floor) bid = floor;
  if (bid > m.ceiling) bid = m.ceiling;
  return String(bid);
}

function main(): void {
  const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  const names = readdirSync(inputDir)
    .filter((n) => n.endsWith(".in"))
    .sort();
  if (names.length === 0) return;
  const name = names[0];
  const text = readFileSync(join(inputDir, name), "utf8");
  const lines = text.split("\n").filter((l) => l.trim() !== "");
  const n = Number(lines[0]);
  const answers: string[] = [];
  for (let i = 0; i < n; i++) {
    const parts = lines[i + 1].trim().split(/\s+/).map(Number);
    answers.push(
      decide({
        order: parts[0],
        size: parts[1],
        ceiling: parts[2],
        capacity: parts[3],
        seat: parts[4],
      }),
    );
  }
  const outName = name.slice(0, -3) + ".out";
  writeFileSync(join(outputDir, outName), answers.join("\n") + "\n");
}

main();
