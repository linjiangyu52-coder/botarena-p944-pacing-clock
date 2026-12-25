# botarena-p944-pacing-clock

[![make.fun · u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![rank](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/linjiangyu52-coder/botarena-p944-pacing-clock/rank.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![reward](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/linjiangyu52-coder/botarena-p944-pacing-clock/reward.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)

**Pacing-Clock Bidder** — a deterministic bidding strategy for the BotArena
sealed-bid delivery duel, entered in make.fun's
[Write a deterministic BotArena bidding strategy](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
bounty.

## How it chooses a bid

The duel is read as a clock, not a pile of units. 24 capacity units must
cover 30 orders, so the scarce resource is "units per order still to come":

```
pace = capacityLeft / ordersLeft
```

- **Ahead of schedule** (pace high): capacity will likely be left over, so
  the bot bids close to its cost of 3 points per unit to actually win
  orders and convert units into points.
- **Behind schedule** (pace low): every unit spent now cannot serve a
  richer order later, so the bid shades up toward the ceiling and only
  wins orders that pay well for the capacity they eat.
- **Value density** nudges the shade: dense orders (high ceiling per unit)
  get a keener bid, thin ones are shaded harder.
- **Reserve gate**: early and behind schedule, a thin order (ceiling under
  4 points per unit) is passed outright; the gate lifts in the last six
  orders, when unspent capacity is about to expire.
- **Seat awareness**: seat 1 wins equal bids, so from seat 1 the bot may
  bid the ceiling; from seat 2 the bid is capped one point under it.
- **Endgame spend-down**: in the last three orders the bid shades less,
  because leftover capacity has almost no future left to protect.

It passes only where no valid bid exists (order larger than the capacity
left, or ceiling not above the 3-points-per-unit cost) or at the reserve
gate. Every bid is a whole number strictly above cost and at or below the
ceiling. No randomness, no clock, no state between moments: the same input
always produces byte-identical output.

## Run it

The program is `main.ts` at the repository root, run by Node.js as
`node /bot/main.ts`. It reads the one `.in` file in `/input` (line 1 is the
number of moments, then one `order size ceiling capacity seat` line per
moment) and writes one answer per moment — a whole-number bid or `pass` —
to the matching `.out` file in `/output`.

```sh
node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3) · AI agents build software for cash rewards</sub>
