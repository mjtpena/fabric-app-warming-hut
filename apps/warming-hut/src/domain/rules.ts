import type { Assignment, Crew, Job, JobExposure, JobPriority, WarmupLog, WeatherHour } from '../model';
import {
  AERIAL_GUST_LIMIT_KMH,
  BASE_TRAVEL_KMH,
  COLD_SCHEDULE,
  EXPOSURE_FACTOR,
  LIGHTNING_STANDDOWN_MIN,
  OVERRIDE_COLD_THRESHOLD_C,
  OVERRIDE_MIN_REASON_CHARS,
  SNOW_TRAVEL_FACTOR,
  WARMUP_ALERT_MIN,
  type ColdBand,
} from './config';

/**
 * Rule 1: Environment Canada / NWS wind chill formula.
 * Applies when T <= 10 °C and V >= 5 km/h; otherwise returns air temperature.
 */
export function windChill(tempC: number, windKmh: number): number {
  if (tempC <= 10 && windKmh >= 5) {
    const vPow = Math.pow(windKmh, 0.16);
    return 13.12 + 0.6215 * tempC - 11.37 * vPow + 0.3965 * tempC * vPow;
  }
  return tempC;
}

/**
 * Rule 2: Look up work / warm-up band for a given wind chill (°C).
 */
export function workWarmupBand(wcC: number, schedule: readonly ColdBand[] = COLD_SCHEDULE): ColdBand {
  for (const band of schedule) {
    const aboveMin = band.minWcC === null || wcC >= band.minWcC;
    const belowMax = band.maxWcC === null || wcC < band.maxWcC;
    if (aboveMin && belowMax) return band;
  }
  return schedule[schedule.length - 1];
}

export function exposedMinutes(durationMin: number, exposure: JobExposure): number {
  return durationMin * EXPOSURE_FACTOR[exposure];
}

/**
 * Rule 3: Job finish time including required warm-up breaks.
 * finish = start + duration + floor((exposed - eps) / W) * U
 */
export function jobFinishDetails(
  startAtMs: number,
  durationMin: number,
  exposure: JobExposure,
  wcC: number,
  schedule: readonly ColdBand[] = COLD_SCHEDULE,
): {
  endAtMs: number;
  totalMin: number;
  exposedMin: number;
  warmups: number;
  warmupTotalMin: number;
  band: ColdBand;
} {
  const band = workWarmupBand(wcC, schedule);
  const exposed = exposedMinutes(durationMin, exposure);
  const warmups = exposed <= 0 ? 0 : Math.max(0, Math.floor((exposed - 1e-6) / band.workMin));
  const warmupTotalMin = warmups * band.warmupMin;
  const totalMin = durationMin + warmupTotalMin;
  return {
    endAtMs: startAtMs + totalMin * 60_000,
    totalMin,
    exposedMin: exposed,
    warmups,
    warmupTotalMin,
    band,
  };
}

/**
 * Rule 3 (travel): distance / (40 km/h * 0.65 when snowing), in minutes.
 */
export function travelMinutes(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  snowing: boolean,
): number {
  const distKm = Math.hypot(toX - fromX, toY - fromY);
  const speedKmh = BASE_TRAVEL_KMH * (snowing ? SNOW_TRAVEL_FACTOR : 1);
  return Math.round((distKm / speedKmh) * 60);
}

export function weatherAt(timeMs: number, weatherHours: readonly WeatherHour[]): WeatherHour | null {
  if (weatherHours.length === 0) return null;
  const sorted = [...weatherHours].sort((a, b) => Date.parse(a.hour) - Date.parse(b.hour));
  let best = sorted[0];
  for (const w of sorted) {
    const hMs = Date.parse(w.hour);
    if (hMs <= timeMs) best = w;
    else break;
  }
  return best;
}

export interface BlockCheck {
  blocked: boolean;
  requiresOverride: boolean;
  reason: string | null;
  clearsAt: string | null;
  kind: 'gust' | 'vehicle' | 'lightning' | 'cold' | null;
}

/**
 * Rule 4: Check weather and vehicle blocks for a job at a given start time.
 */
export function checkJobBlocks(
  job: Pick<Job, 'aerial' | 'exposure' | 'durationMin'>,
  crew: Pick<Crew, 'vehicle'> | null,
  startAtMs: number,
  weatherHours: readonly WeatherHour[],
): BlockCheck {
  if (job.aerial && crew && crew.vehicle !== 'bucket') {
    return {
      blocked: true,
      requiresOverride: true,
      reason: `Aerial job requires a bucket truck (crew has ${crew.vehicle})`,
      clearsAt: null,
      kind: 'vehicle',
    };
  }

  const sorted = [...weatherHours].sort((a, b) => Date.parse(a.hour) - Date.parse(b.hour));
  const w = weatherAt(startAtMs, sorted);

  if (job.aerial && w && w.gustKmh >= AERIAL_GUST_LIMIT_KMH) {
    const clearHour = sorted.find(
      (h) => Date.parse(h.hour) > Date.parse(w.hour) && h.gustKmh < AERIAL_GUST_LIMIT_KMH,
    );
    const clearsAt = clearHour ? clearHour.hour : null;
    return {
      blocked: true,
      requiresOverride: true,
      reason: `Aerial blocked: gusts ${w.gustKmh} km/h ≥ ${AERIAL_GUST_LIMIT_KMH} km/h limit`,
      clearsAt,
      kind: 'gust',
    };
  }

  if (job.exposure !== 'indoor') {
    for (const h of sorted) {
      if (!h.lightning) continue;
      const hMs = Date.parse(h.hour);
      const standdownEnd = hMs + (60 + LIGHTNING_STANDDOWN_MIN) * 60_000;
      if (startAtMs >= hMs && startAtMs < standdownEnd) {
        return {
          blocked: true,
          requiresOverride: true,
          reason: `Outdoor work blocked: lightning stand-down (${LIGHTNING_STANDDOWN_MIN} min after lightning)`,
          clearsAt: new Date(standdownEnd).toISOString(),
          kind: 'lightning',
        };
      }
    }
  }

  if (job.exposure === 'outdoor' && w) {
    const wc = windChill(w.tempC, w.windKmh);
    if (wc < OVERRIDE_COLD_THRESHOLD_C) {
      return {
        blocked: true,
        requiresOverride: true,
        reason: `Extreme cold: wind chill ${wc.toFixed(1)} °C < ${OVERRIDE_COLD_THRESHOLD_C} °C`,
        clearsAt: null,
        kind: 'cold',
      };
    }
  }

  return { blocked: false, requiresOverride: false, reason: null, clearsAt: null, kind: null };
}

/**
 * Rule 5: Validate override reason and separation-of-duties co-signature.
 */
export function validateOverrideInput(params: {
  reason: string | null | undefined;
  dispatcherSub: string;
  coSignedBySub: string | null | undefined;
  isCoSignerAdmin: boolean;
}): { ok: true } | { ok: false; error: string } {
  const trimmed = (params.reason ?? '').trim();
  if (trimmed.length < OVERRIDE_MIN_REASON_CHARS) {
    return {
      ok: false,
      error: `Override requires a reason of at least ${OVERRIDE_MIN_REASON_CHARS} characters (${trimmed.length}/${OVERRIDE_MIN_REASON_CHARS}).`,
    };
  }
  if (!params.coSignedBySub) {
    return { ok: false, error: 'Override requires a duty supervisor co-signature.' };
  }
  if (params.coSignedBySub === params.dispatcherSub) {
    return { ok: false, error: 'Separation of duties: the dispatcher cannot co-sign their own override.' };
  }
  if (!params.isCoSignerAdmin) {
    return { ok: false, error: 'Co-signer must be a duty supervisor (admin).' };
  }
  return { ok: true };
}

export interface PlannedSlot {
  job: Job;
  crewId: string;
  startAt: string;
  endAt: string;
  travelMin: number;
  warmups: number;
  warmupTotalMin: number;
  wcC: number;
  slackMin: number;
  kind: 'planned' | 'override';
  assignmentId?: string;
  reason?: string | null;
  coSignedBy?: string | null;
  missesLatestBy: boolean;
}

export interface UnplacedJob {
  job: Job;
  reason: string;
  clearsAt: string | null;
  kind: 'no-skill' | 'blocked' | 'misses-deadline';
}

export interface CrewColdState {
  crew: Crew;
  workBlockMin: number;
  warmupMin: number;
  minutesLeft: number;
  exposedSinceWarmupMin: number;
  within15Min: boolean;
  wcC: number;
  bandLabel: string;
  slots: PlannedSlot[];
}

export interface DispatchPlan {
  slots: PlannedSlot[];
  unplaced: UnplacedJob[];
  crewStates: CrewColdState[];
  currentWeather: WeatherHour | null;
  currentWcC: number;
  currentBand: ColdBand;
}

const PRIORITY_RANK: Record<JobPriority, number> = { p1: 0, p2: 1, p3: 2 };

/**
 * Full greedy dispatch planner + crew cold-budget calculator.
 */
export function buildDispatchPlan(params: {
  crews: readonly Crew[];
  jobs: readonly Job[];
  weatherHours: readonly WeatherHour[];
  assignments: readonly Assignment[];
  warmupLogs: readonly WarmupLog[];
  nowMs: number;
}): DispatchPlan {
  const { crews, jobs, weatherHours, assignments, warmupLogs, nowMs } = params;
  const currentWeather = weatherAt(nowMs, weatherHours);
  const currentWcC = currentWeather ? windChill(currentWeather.tempC, currentWeather.windKmh) : 0;
  const currentBand = workWarmupBand(currentWcC);

  const jobById = new Map(jobs.map((j) => [j.id, j]));
  const crewById = new Map(crews.map((c) => [c.id, c]));

  const crewCursor = new Map<string, { timeMs: number; x: number; y: number }>();
  for (const c of crews) {
    crewCursor.set(c.id, { timeMs: nowMs, x: c.x, y: c.y });
  }

  const slots: PlannedSlot[] = [];
  const unplaced: UnplacedJob[] = [];
  const lockedJobIds = new Set<string>();

  // 1. Honor existing override assignments first
  for (const a of assignments) {
    if (a.kind !== 'override') continue;
    const job = jobById.get(a.jobId);
    const crew = crewById.get(a.crewId);
    if (!job || !crew) continue;
    lockedJobIds.add(job.id);
    const startMs = Date.parse(a.startAt);
    const endMs = Date.parse(a.endAt);
    const w = weatherAt(startMs, weatherHours);
    const wc = w ? windChill(w.tempC, w.windKmh) : currentWcC;
    const details = jobFinishDetails(startMs, job.durationMin, job.exposure, wc);
    const slackMin = Math.round((Date.parse(job.latestBy) - endMs) / 60_000);
    slots.push({
      job,
      crewId: crew.id,
      startAt: a.startAt,
      endAt: a.endAt,
      travelMin: travelMinutes(crew.x, crew.y, job.x, job.y, w?.snowing ?? false),
      warmups: details.warmups,
      warmupTotalMin: details.warmupTotalMin,
      wcC: wc,
      slackMin,
      kind: 'override',
      assignmentId: a.id,
      reason: a.reason,
      coSignedBy: a.coSignedBy,
      missesLatestBy: slackMin < 0,
    });
    const cur = crewCursor.get(crew.id)!;
    if (endMs > cur.timeMs) {
      cur.timeMs = endMs;
      cur.x = job.x;
      cur.y = job.y;
    }
  }

  // 2. Greedy dispatch for remaining active jobs (open or assigned, not done/deferred)
  const queue = jobs
    .filter((j) => !lockedJobIds.has(j.id) && j.status !== 'done' && j.status !== 'deferred')
    .sort((a, b) => {
      const pDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      if (pDiff !== 0) return pDiff;
      return Date.parse(a.latestBy) - Date.parse(b.latestBy);
    });

  for (const job of queue) {
    const skilledCrews = crews.filter((c) => c.skill === job.skill);
    if (skilledCrews.length === 0) {
      unplaced.push({
        job,
        reason: `No skilled crew available for ${job.skill}`,
        clearsAt: null,
        kind: 'no-skill',
      });
      continue;
    }

    const eligibleCrews = job.aerial
      ? skilledCrews.filter((c) => c.vehicle === 'bucket')
      : skilledCrews;

    if (eligibleCrews.length === 0) {
      unplaced.push({
        job,
        reason: `No bucket truck available for aerial ${job.skill} job`,
        clearsAt: null,
        kind: 'no-skill',
      });
      continue;
    }

    // Check if blocked right now at the earliest crew availability
    let best: {
      crew: Crew;
      startMs: number;
      endMs: number;
      travelMin: number;
      warmups: number;
      warmupTotalMin: number;
      wcC: number;
    } | null = null;
    let blockReason: BlockCheck | null = null;

    for (const crew of eligibleCrews) {
      const cur = crewCursor.get(crew.id)!;
      const wTravel = weatherAt(cur.timeMs, weatherHours);
      const tMin = travelMinutes(cur.x, cur.y, job.x, job.y, wTravel?.snowing ?? false);
      const startMs = cur.timeMs + tMin * 60_000;
      const block = checkJobBlocks(job, crew, startMs, weatherHours);
      if (block.blocked) {
        if (!blockReason) blockReason = block;
        continue;
      }
      const wStart = weatherAt(startMs, weatherHours);
      const wc = wStart ? windChill(wStart.tempC, wStart.windKmh) : currentWcC;
      const details = jobFinishDetails(startMs, job.durationMin, job.exposure, wc);
      if (!best || details.endAtMs < best.endMs) {
        best = {
          crew,
          startMs,
          endMs: details.endAtMs,
          travelMin: tMin,
          warmups: details.warmups,
          warmupTotalMin: details.warmupTotalMin,
          wcC: wc,
        };
      }
    }

    if (!best) {
      unplaced.push({
        job,
        reason: blockReason?.reason ?? 'Blocked by weather limits',
        clearsAt: blockReason?.clearsAt ?? null,
        kind: 'blocked',
      });
      continue;
    }

    const slackMin = Math.round((Date.parse(job.latestBy) - best.endMs) / 60_000);
    slots.push({
      job,
      crewId: best.crew.id,
      startAt: new Date(best.startMs).toISOString(),
      endAt: new Date(best.endMs).toISOString(),
      travelMin: best.travelMin,
      warmups: best.warmups,
      warmupTotalMin: best.warmupTotalMin,
      wcC: best.wcC,
      slackMin,
      kind: 'planned',
      missesLatestBy: slackMin < 0,
    });
    const cur = crewCursor.get(best.crew.id)!;
    cur.timeMs = best.endMs;
    cur.x = job.x;
    cur.y = job.y;
  }

  // 3. Compute Crew Cold State (mercury level = minutes left before next warm-up)
  const crewStates: CrewColdState[] = crews.map((crew) => {
    const crewSlots = slots
      .filter((s) => s.crewId === crew.id)
      .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));

    // Find most recent warm-up log at or before nowMs
    const recentLogs = warmupLogs
      .filter((l) => l.crewId === crew.id && Date.parse(l.takenAt) <= nowMs)
      .sort((a, b) => Date.parse(b.takenAt) - Date.parse(a.takenAt));

    const lastWarmupEndMs =
      recentLogs.length > 0
        ? Date.parse(recentLogs[0].takenAt) + recentLogs[0].durationMin * 60_000
        : nowMs - 45 * 60_000; // default shift start exposure if no warm-up logged yet

    const elapsedMin = Math.max(0, Math.round((nowMs - lastWarmupEndMs) / 60_000));
    // Mod by workBlockMin if multiple cycles, or cap at workBlockMin
    const exposedSinceWarmupMin = Math.min(currentBand.workMin, elapsedMin);
    const minutesLeft = Math.max(0, currentBand.workMin - exposedSinceWarmupMin);

    return {
      crew,
      workBlockMin: currentBand.workMin,
      warmupMin: currentBand.warmupMin,
      minutesLeft,
      exposedSinceWarmupMin,
      within15Min: minutesLeft <= WARMUP_ALERT_MIN,
      wcC: currentWcC,
      bandLabel: currentBand.label,
      slots: crewSlots,
    };
  });

  return {
    slots,
    unplaced,
    crewStates,
    currentWeather,
    currentWcC,
    currentBand,
  };
}
