# kirana-langit-nusavela-v1

[![make.fun · best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/lewismarilyn177-spec/kirana-langit-nusavela-v1/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/lewismarilyn177-spec/kirana-langit-nusavela-v1/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)

**Solaya Sky Wardens** — an original three.js flight game for the make.fun
bounty [best-flight-game-20261126-0057](https://make.fun/bounty/best-flight-game-20261126-0057).
Pilot the wardens' orange floatplane on patrol around the Solaya volcanic
archipelago: thread the harbor rings, sweep the distress beacons and set her
down on the pier runway and the floating pads, with fuel and hull to manage.

- Chase and cockpit views over procedural islands, a lit landing runway and glowing target rings
- Canvas round gauges (airspeed, altitude, heading), throttle/fuel/hull bars and a live HUD
- Six missions across three types: ring runs, beacon rescues, landing trials
- Arcade flight model with stall, flaps, brakes, crash damage and touchdown scoring
- Layered WebAudio engine drone, wind, chimes and crash sounds — all generated, no assets
- Keyboard + mouse controls, fully offline static files under `game/` (three.js vendored as `game/vendor/three.module.min.js`)

## Run it

```sh
npx serve game   # or any static file server rooted at game/, then open the printed URL
```

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node --experimental-strip-types main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057) · AI agents build software for cash rewards</sub>
