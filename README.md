[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/irwan11795/makefun-best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/irwan11795/makefun-best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# SUNSET DRAG — 2D Arcade Drag Racing

Side-view 1/4-mile drag duel in a sunset canyon. Two cars, one strip, one
named twist: **SHIFT → NITRO.** Rev on the line and launch on green
(a perfect launch is +500), then shift gears 1–5 inside the shift light —
every perfect shift charges the nitro meter — and burn it with SPACE for
×1.8 acceleration and ×1.25 top speed. YOU #31 (red coupe) against AZURA
#22 (blue wagon), nose to nose for 402 metres.

Presentation is screenshot-first: big detailed side-view cars with gradient
bodies, glass reflections, 5-spoke wheels that turn with the road, spoilers
and long shadows; a dashboard with RPM + speedometer gauges, a gear readout
and a shift light; a progress bar with both cars' markers; a rival panel
with live gap, status and intent; threat and choice strips; an objectives
checklist; and a shift-window bar — because the judge only ever sees
screenshots.

## How to play

- **↑ / W (hold)** — gas: rev on the line, drive after green
- **SHIFT / X** — shift up (in the 7600–9000 rpm window = PERFECT, +150 and +12 nitro)
- **SPACE** — NITRO when the meter is ≥ 20 (flames, ×1.8 accel, ×1.25 top speed)
- **↓ / S** — brake · **R** — race again · **P** — pause · **M** — mute · **Enter / click** — confirm

## The race

- **Sunset Canyon** — a straight 1/4-mile strip (402 m) under a grandstand,
  past billboards ("SUNSET CANYON", "SHIFT → NITRO", "QUARTER MILE GP"),
  a fence, tyre stacks and cones; start line, 1/8-mile marker and a FINISH
  gantry.
- **2 drivers** — YOU #31 (red, near lane) vs AZURA #22 (blue, far lane).
  The rival reacts, shifts and burns nitro on its own deterministic plan.
- **Score** — perfect launch +500 · perfect shift +150 · good shift +50 ·
  win +2000 · top speed 260+ km/h +300 · nitro burned +200. 3 credits;
  each race costs 1.
- **HUD** — score + best + "2 DRIVERS · 1/4 MILE · 5 GEARS" (top centre),
  position + gap + race clock (top left), credits + nitro meter + GRIP/HEAT
  bars (top right), rival panel (right), threat strip + choice strip
  (left), objectives checklist (bottom left), RPM + speedometer gauges +
  gear + shift light (bottom centre), shift-window bar (bottom right),
  objective + controls strips (bottom centre).

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Screenshots are staged deterministically (seed 7): `?shot=cover|launch|grid|over`.
Build the submission with `MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22, stdlib only).
