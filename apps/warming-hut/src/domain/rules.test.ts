import { describe, expect, it } from 'vitest';

import type { Crew, Job, WeatherHour } from '../model';
import {
  buildDispatchPlan,
  checkJobBlocks,
  jobFinishDetails,
  travelMinutes,
  validateOverrideInput,
  windChill,
  workWarmupBand,
} from './rules';

describe('Warming Hut domain rules', () => {
  it('AC1: wind chill at -10 °C and 30 km/h is -19.5 °C ±0.1', () => {
    const wc = windChill(-10, 30);
    expect(wc).toBeCloseTo(-19.5, 1);
    // Edge cases: T > 10 or V < 5 returns air temp
    expect(windChill(12, 30)).toBe(12);
    expect(windChill(-10, 4)).toBe(-10);
  });

  it('AC2: 150-minute outdoor job at WC = -20 finishes in 160 minutes (one 10-min warm-up)', () => {
    const start = Date.parse('2026-01-15T10:00:00.000Z');
    const details = jobFinishDetails(start, 150, 'outdoor', -20);
    expect(details.band.workMin).toBe(75);
    expect(details.band.warmupMin).toBe(10);
    expect(details.warmups).toBe(1);
    expect(details.warmupTotalMin).toBe(10);
    expect(details.totalMin).toBe(160);
    expect(details.endAtMs - start).toBe(160 * 60_000);

    // Mixed job counts half duration as exposed (75 min -> 0 warmups before last minute)
    const mixed = jobFinishDetails(start, 150, 'mixed', -20);
    expect(mixed.exposedMin).toBe(75);
    expect(mixed.warmups).toBe(0);

    // Indoor job has 0 exposed minutes
    const indoor = jobFinishDetails(start, 180, 'indoor', -30);
    expect(indoor.warmups).toBe(0);
    expect(indoor.totalMin).toBe(180);
  });

  it('workWarmupBand covers all 5 ACGIH-style cold bands', () => {
    expect(workWarmupBand(-10).workMin).toBe(120);
    expect(workWarmupBand(-15).workMin).toBe(120);
    expect(workWarmupBand(-20).workMin).toBe(75);
    expect(workWarmupBand(-30).workMin).toBe(55);
    expect(workWarmupBand(-40).workMin).toBe(40);
    expect(workWarmupBand(-46).emergencyOnly).toBe(true);
  });

  it('travelMinutes slows by 0.65x when snowing', () => {
    expect(travelMinutes(0, 0, 20, 0, false)).toBe(30); // 20 km / 40 km/h = 30 min
    expect(travelMinutes(0, 0, 20, 0, true)).toBe(46); // 20 / 26 * 60 = 46.15 -> 46 min
  });

  it('AC3: aerial job during 48 km/h gust is blocked with reason and clear time', () => {
    const weather: WeatherHour[] = [
      { id: 'w1', hour: '2026-01-15T10:00:00.000Z', tempC: -12, windKmh: 28, gustKmh: 48, snowing: true, lightning: false, createdBy: 'u1' },
      { id: 'w2', hour: '2026-01-15T11:00:00.000Z', tempC: -11, windKmh: 28, gustKmh: 48, snowing: true, lightning: false, createdBy: 'u1' },
      { id: 'w3', hour: '2026-01-15T12:00:00.000Z', tempC: -10, windKmh: 20, gustKmh: 30, snowing: false, lightning: false, createdBy: 'u1' },
    ];
    const job: Pick<Job, 'aerial' | 'exposure' | 'durationMin'> = {
      aerial: true,
      exposure: 'outdoor',
      durationMin: 60,
    };
    const bucketCrew: Pick<Crew, 'vehicle'> = { vehicle: 'bucket' };
    const block = checkJobBlocks(job, bucketCrew, Date.parse('2026-01-15T10:15:00.000Z'), weather);
    expect(block.blocked).toBe(true);
    expect(block.kind).toBe('gust');
    expect(block.reason).toContain('48 km/h');
    expect(block.clearsAt).toBe('2026-01-15T12:00:00.000Z');
  });

  it('lightning blocks outdoor work for 30 minutes after lightning hour', () => {
    const weather: WeatherHour[] = [
      { id: 'w1', hour: '2026-01-15T13:00:00.000Z', tempC: -5, windKmh: 15, gustKmh: 20, snowing: false, lightning: true, createdBy: 'u1' },
    ];
    const job: Pick<Job, 'aerial' | 'exposure' | 'durationMin'> = {
      aerial: false,
      exposure: 'outdoor',
      durationMin: 45,
    };
    const block = checkJobBlocks(job, null, Date.parse('2026-01-15T14:15:00.000Z'), weather);
    expect(block.blocked).toBe(true);
    expect(block.kind).toBe('lightning');
    expect(block.clearsAt).toBe('2026-01-15T14:30:00.000Z');
  });

  it('AC4: override without 30-char reason or self-co-signed is refused', () => {
    const shortReason = validateOverrideInput({
      reason: 'Too short',
      dispatcherSub: 'disp-1',
      coSignedBySub: 'sup-1',
      isCoSignerAdmin: true,
    });
    expect(shortReason.ok).toBe(false);

    const selfSigned = validateOverrideInput({
      reason: 'Emergency feeder restoration for hospital substation backup.',
      dispatcherSub: 'sup-1',
      coSignedBySub: 'sup-1',
      isCoSignerAdmin: true,
    });
    expect(selfSigned.ok).toBe(false);

    const nonAdmin = validateOverrideInput({
      reason: 'Emergency feeder restoration for hospital substation backup.',
      dispatcherSub: 'disp-1',
      coSignedBySub: 'disp-2',
      isCoSignerAdmin: false,
    });
    expect(nonAdmin.ok).toBe(false);

    const valid = validateOverrideInput({
      reason: 'Emergency feeder restoration for hospital substation backup.',
      dispatcherSub: 'disp-1',
      coSignedBySub: 'sup-1',
      isCoSignerAdmin: true,
    });
    expect(valid.ok).toBe(true);
  });

  it('AC5: crew cold state mercury minutesLeft and within15Min agree', () => {
    const nowMs = Date.parse('2026-01-15T10:15:00.000Z');
    const crews: Crew[] = [
      { id: 'c1', callsign: 'Pine-1', depot: 'North', skill: 'lineworker', vehicle: 'bucket', headcount: 3, x: 0, y: 0, createdBy: 'u1' },
    ];
    const weather: WeatherHour[] = [
      { id: 'w1', hour: '2026-01-15T10:00:00.000Z', tempC: -12, windKmh: 25, gustKmh: 30, snowing: false, lightning: false, createdBy: 'u1' },
    ];
    // At -12 C, 25 km/h -> WC ~ -21.2 C -> 75 min work block. Last warmup ended 65 min ago -> 10 min left -> within15Min = true
    const plan = buildDispatchPlan({
      crews,
      jobs: [],
      weatherHours: weather,
      assignments: [],
      warmupLogs: [
        { id: 'l1', crewId: 'c1', takenAt: '2026-01-15T09:00:00.000Z', durationMin: 10, note: null, createdBy: 'u1' },
      ],
      nowMs,
    });
    expect(plan.crewStates[0].workBlockMin).toBe(75);
    expect(plan.crewStates[0].minutesLeft).toBe(10);
    expect(plan.crewStates[0].within15Min).toBe(true);
  });
});
