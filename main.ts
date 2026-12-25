// Pacing-Clock Bidder — a deterministic BotArena sealed-bid strategy.
//
// Short note on how it chooses a bid:
// The duel is read as a clock, not a pile of units. 24 capacity units must
// cover 30 orders, so the scarce resource is really "units per order still
// to come". Each moment, the bot compares the capacity it has left with the
// orders remaining (including this one):
//
//   pace = capacityLeft / ordersLeft
//
// When pace is high the bot is ahead of schedule: capacity will likely be
// left over at the end, so it bids close to its cost (3 points per unit,
// plus one) to actually win orders and convert units into points. When
// pace is low the bot is behind schedule: every unit spent now is a unit
// that cannot serve a richer order later, so it shades its bid up toward
// the ceiling and only wins orders that pay well for the capacity they eat.
//
// The shade is a fraction of the headroom between the cheapest valid bid
// (cost + 1) and the ceiling. The fraction falls as pace rises, and it is
// nudged by the order's value density (ceiling per unit): dense orders are
// worth winning, so they get a slightly keener bid than thin ones.
//
// Two refinements sit on top of the pacing shade. First, a reserve gate:
// early in the duel, when pace is already low, a thin order (ceiling under
// 4 points per unit, barely above cost) is passed outright instead of
// shaded — winning it at any price spends units that a later, denser order
// would pay more for. The gate lifts in the last six orders, when unspent
// capacity is about to expire worthless. Second, seat awareness: seat 1
// wins equal bids, so from seat 1 the bot may bid the ceiling itself; from
// seat 2 a ceiling bid only ties and loses, so the bid is capped one point
// under the ceiling whenever there is headroom to do so.
//
// Hard rules, checked before any pacing math: pass when the order needs
// more capacity than is left, and pass when the ceiling is not above the
// cost of 3 points per unit, because then no valid bid exists. Every bid
// emitted is a whole number strictly above cost and at or below the
// ceiling. No randomness, no clock, no state between moments: the same
// input file always produces byte-identical output.

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

interface Moment {
  order: number;
  size: number;
  ceiling: number;
  capacity: number;
  seat: number;
}

const COST_PER_UNIT = 3;
const ORDERS_PER_DUEL = 30;

function clamp(x: number, lo: number, hi: number): number {
  return x < lo ? lo : x > hi ? hi : x;
}

// Fraction of the headroom (cheapest valid bid .. ceiling) to add on top of
// the cheapest valid bid. 0 = bid cost+1, 1 = bid the ceiling.
function shadeFraction(m: Moment): number {
  const ordersLeft = ORDERS_PER_DUEL - m.order + 1;
  const pace = m.capacity / ordersLeft; // units available per remaining order
  // pace is 0.8 at the opening (24/30) and falls as capacity is spent
  // faster than the clock runs down; it rises late if capacity was hoarded.
  // The shade line is deliberately high: with only 24 units for roughly 90
  // units of demand, capacity is the binding constraint all duel long, so
  // margin per unit matters more than win rate. pace 0.2 shades to the
  // ceiling (take it only at full price), the opening pace 0.8 shades
  // about 70% of the headroom, and a hoarded endgame pace above 2 shades
  // almost nothing (spend it or lose it).
  let shade = 1.15 - pace * 0.55;
  // Endgame spend-down: in the last three orders, leftover capacity has
  // almost no future left to protect, so bid keener than pace alone says.
  if (ordersLeft <= 3) shade -= 0.25;
  // Value density: ceiling points per capacity unit, roughly 1.6..28.
  // A dense order (say 6+ per unit) earns a keener bid; a thin one (under
  // 4 per unit, barely above the 3-point cost) is shaded harder.
  const density = m.ceiling / m.size;
  shade += clamp((4.5 - density) * 0.06, -0.12, 0.18);
  return clamp(shade, 0, 1);
}

function decide(m: Moment): string {
  const cheapest = COST_PER_UNIT * m.size + 1;
  if (m.size > m.capacity) return "pass";
  if (cheapest > m.ceiling) return "pass";
  const ordersLeft = ORDERS_PER_DUEL - m.order + 1;
  const pace = m.capacity / ordersLeft;
  const density = m.ceiling / m.size;
  // Reserve gate: behind schedule early, do not spend scarce units on a
  // thin order at any price; a denser order later will pay more per unit.
  if (ordersLeft > 6 && pace < 0.6 && density < 4.0) return "pass";
  const headroom = m.ceiling - cheapest;
  let bid = cheapest + Math.floor(headroom * shadeFraction(m));
  // Seat 2 loses ties, so a ceiling bid from seat 2 is wasted: cap it one
  // point under the ceiling when that still leaves a valid bid.
  if (m.seat === 2 && bid >= m.ceiling && m.ceiling - 1 >= cheapest) {
    bid = m.ceiling - 1;
  }
  return String(clamp(bid, cheapest, m.ceiling));
}

function main(): void {
  const inputDir = "/input";
  const outputDir = "/output";
  const files = readdirSync(inputDir).filter((f) => f.endsWith(".in")).sort();
  if (files.length === 0) return;
  const name = files[0];
  const text = readFileSync(join(inputDir, name), "utf8");
  const lines = text.split("\n").filter((l) => l.trim().length > 0);
  const n = Number(lines[0]);
  const answers: string[] = [];
  for (let i = 1; i <= n; i++) {
    const parts = lines[i].trim().split(/\s+/).map(Number);
    const moment: Moment = {
      order: parts[0],
      size: parts[1],
      ceiling: parts[2],
      capacity: parts[3],
      seat: parts[4],
    };
    answers.push(decide(moment));
  }
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, name.replace(/\.in$/, ".out")), answers.join("\n") + "\n");
}

main();
