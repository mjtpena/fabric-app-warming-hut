# Warming Hut (Cold-Stress Dispatch)

Dispatch with the cold built in: wind chill from the hourly forecast sets the longest continuous outdoor stint, jobs are timed with their warm-ups, gust and lightning limits block unsafe work, and overrides require a 30-character reason and a separate duty supervisor's co-signature.

![Screenshot](apps/warming-hut/docs/screenshot.png)


## This repository

```text
apps/warming-hut/   the app: React + Vite frontend, Rayfin data model (rayfin/), tests, demo walkthrough
shared/         shared package (@x10/shared): data store, sign-in runtime, UI kit, charts
tools/          deploy, seed, SQL and secrets-check scripts
```

Quick start (no Fabric tenant needed, runs in demo mode with sample data):

```bash
npm install
npm run dev
```

## The problem & standard

After a winter storm, utility and roads crews work outdoors for 10 hours in wind. Dispatching by distance and priority alone forgets that a crew at −20 °C wind chill needs scheduled warm-up breaks, that a bucket truck cannot lift in gusts at or above 40 km/h, and that lightning stops outdoor work for 30 minutes. Warming Hut uses the Environment Canada / NWS wind-chill formula and an editable ACGIH-style cold-stress work/warm-up schedule (operational planning aid; not legal or occupational-health advice).

## What it looks like

- **Centrepiece (Wall of thermometers):** The back wall of a mountain hut with a wood-stove ember glow at the left edge and one tall mercury thermometer per crew. Mercury height shows minutes left before the crew's next required warm-up, with hanging job tags scaled to duration, warm-up knots, and a held/blocked rail for weather-blocked jobs.
- **Lenses (1–5):** Cold budget, Priority, Slack, Skill, Travel.
- **Tools:** **Radio** (job intake), **Hut board** (dispatch plan & co-signed overrides), **Stove log** (record warm-up breaks), **Weather mast** (hourly forecast & wind-chill chart), **Shift report** (printable summary).
- **Fallbacks:** Pure SVG renderer (no WebGL dependency), full accessible List view via `ViewToggle`, reduced-motion support, designed light and dark themes.

## Prerequisites

- Microsoft Fabric workspace with Fabric Apps enabled and Edit permission
- Node.js 20+

## Run locally

```bash
npm install
cd apps/warming-hut
npm run dev          # demo mode with deterministic seed & persona switcher (port 5325)
npm run dev:fabric   # connected to Fabric via Rayfin local dev
```

## Deploy

```bash
cd apps/warming-hut
npx rayfin up --workspace-id <id>
```

## Seed

```bash
cd apps/warming-hut
npm run seed:fabric -- --admin-email you@org.com
```

## How it works

| Entity | Purpose | Row-level security |
| --- | --- | --- |
| `Crew` | Callsign, depot, skill, vehicle, headcount, coordinates | Authenticated read; create/update/delete `createdBy == claims.sub` |
| `Job` | Ref, title, skill, duration, `latestBy`, priority, exposure, aerial | Authenticated read; create/update/delete `createdBy == claims.sub` |
| `WeatherHour` | Hourly temp, wind, gust, snowing, lightning | Authenticated read; create/update/delete `createdBy == claims.sub` |
| `Assignment` | Planned or co-signed `override` assignment | Authenticated read; create/update/delete `createdBy == claims.sub` |
| `WarmupLog` | Recorded stove/cab warm-up breaks | Authenticated read; create/update/delete `createdBy == claims.sub` |

Separation of duties (co-signer must be an admin different from the dispatcher) and the 30-character override reason are enforced in `src/domain/rules.ts` and `src/domain/dispatch.ts`.

## Known limits

- Rayfin's row-policy DSL checks ownership (`createdBy == claims.sub`); separation-of-duties co-signature and admin checks are enforced in the domain layer.
- Travel time uses Euclidean distance from crew coordinates rather than road-network routing.

## Later

- Live weather-station API ingestion into `WeatherHour`.
- Mobile crew check-in for Stove log entries.

## Gallery

**Title:** 12 Days of Fabric Apps: Day 10.3 – Warming Hut  
**Blurb:** After a winter storm, utility and roads crews face ten-hour shifts in biting wind. Warming Hut builds wind chill, warm-up breaks, 40 km/h aerial gust limits, and lightning stand-downs directly into dispatch. A timber wall of crew mercury thermometers shows minutes left before each crew's next warm-up, with hanging job tags and co-signed overrides enforced by separation of duties. Built for AI at Work on Microsoft Fabric Apps.  
**Tags:** `Partner | 12 Days of Fabric Apps`

## License

MIT. See [LICENSE](LICENSE).
