import type { DataStore } from '@x10/shared/data';
import type { SeedContext } from '@x10/shared/runtime';

import type { CrewSkill, JobExposure, JobPriority, Schema, VehicleKind } from './model';

function shiftIso(baseDate: Date, hour: number, minute = 0): string {
  const d = new Date(
    Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth(), baseDate.getUTCDate(), hour, minute, 0, 0),
  );
  return d.toISOString();
}

export function defaultShiftClockMs(now: Date): number {
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 10, 15, 0, 0);
}

export async function seed(store: DataStore<Schema>, ctx: SeedContext): Promise<void> {
  const sup = 'demo-supervisor';
  const disp = 'demo-dispatcher';
  const base = ctx.now;

  const crewSpecs: Array<{
    callsign: string;
    depot: string;
    skill: CrewSkill;
    vehicle: VehicleKind;
    headcount: number;
    x: number;
    y: number;
    warmupHour: number;
    warmupMin: number;
  }> = [
    { callsign: 'Timber-1', depot: 'North Ridge Depot', skill: 'lineworker', vehicle: 'bucket', headcount: 3, x: 2.0, y: 1.5, warmupHour: 8, warmupMin: 55 },
    { callsign: 'Timber-2', depot: 'North Ridge Depot', skill: 'lineworker', vehicle: 'bucket', headcount: 3, x: 3.2, y: 2.8, warmupHour: 9, warmupMin: 25 },
    { callsign: 'Spruce-3', depot: 'North Ridge Depot', skill: 'lineworker', vehicle: 'truck', headcount: 2, x: 1.4, y: 4.0, warmupHour: 9, warmupMin: 40 },
    { callsign: 'Cedar-4', depot: 'North Ridge Depot', skill: 'tree', vehicle: 'bucket', headcount: 3, x: 4.5, y: 1.2, warmupHour: 8, warmupMin: 52 },
    { callsign: 'Birch-5', depot: 'Valley Yard', skill: 'tree', vehicle: 'truck', headcount: 2, x: -3.0, y: 2.1, warmupHour: 9, warmupMin: 35 },
    { callsign: 'Alder-6', depot: 'Valley Yard', skill: 'plumber', vehicle: 'van', headcount: 2, x: -2.2, y: -1.8, warmupHour: 9, warmupMin: 48 },
    { callsign: 'Gravel-7', depot: 'Valley Yard', skill: 'roads', vehicle: 'truck', headcount: 3, x: -4.1, y: -0.5, warmupHour: 8, warmupMin: 58 },
    { callsign: 'Plow-8', depot: 'Valley Yard', skill: 'roads', vehicle: 'truck', headcount: 2, x: -1.5, y: -3.2, warmupHour: 9, warmupMin: 20 },
  ];

  const crews = [];
  for (const c of crewSpecs) {
    const created = await store.repo('Crew').create({
      callsign: c.callsign,
      depot: c.depot,
      skill: c.skill,
      vehicle: c.vehicle,
      headcount: c.headcount,
      x: c.x,
      y: c.y,
      createdBy: sup,
    });
    crews.push(created);

    await store.repo('WarmupLog').create({
      crewId: created.id,
      takenAt: shiftIso(base, c.warmupHour, c.warmupMin),
      durationMin: 10,
      note: 'Morning stove break',
      createdBy: disp,
    });
  }

  const weatherSpecs: Array<[number, number, number, number, boolean, boolean]> = [
    [4, -16, 26, 32, true, false],
    [5, -17, 30, 36, true, false],
    [6, -16, 28, 34, true, false],
    [7, -15, 25, 32, true, false],
    [8, -14, 24, 30, true, false],
    [9, -13, 25, 34, true, false],
    [10, -12, 26, 48, true, false],
    [11, -11, 27, 48, true, false],
    [12, -10, 22, 32, false, false],
    [13, -9, 24, 34, true, true],
    [14, -10, 20, 28, false, false],
    [15, -11, 18, 26, false, false],
    [16, -13, 20, 28, false, false],
    [17, -14, 22, 30, true, false],
    [18, -15, 24, 32, true, false],
    [19, -16, 24, 32, true, false],
  ];

  for (const [hour, tempC, windKmh, gustKmh, snowing, lightning] of weatherSpecs) {
    await store.repo('WeatherHour').create({
      hour: shiftIso(base, hour, 0),
      tempC,
      windKmh,
      gustKmh,
      snowing,
      lightning,
      createdBy: sup,
    });
  }

  const jobSpecs: Array<{
    ref: string;
    title: string;
    skill: CrewSkill;
    x: number;
    y: number;
    durationMin: number;
    latestHour: number;
    priority: JobPriority;
    exposure: JobExposure;
    aerial: boolean;
  }> = [
    { ref: 'WH-101', title: 'Feeder 4 crossarm splice', skill: 'lineworker', x: 3.5, y: 2.2, durationMin: 90, latestHour: 12, priority: 'p1', exposure: 'outdoor', aerial: true },
    { ref: 'WH-102', title: 'Ridge transformer fuse swap', skill: 'lineworker', x: 5.1, y: 3.4, durationMin: 60, latestHour: 13, priority: 'p1', exposure: 'outdoor', aerial: true },
    { ref: 'WH-103', title: 'Hospital backup transfer switch', skill: 'lineworker', x: 1.8, y: 1.0, durationMin: 75, latestHour: 12, priority: 'p1', exposure: 'outdoor', aerial: true },
    { ref: 'WH-104', title: 'Substation 2 heater cabinet', skill: 'lineworker', x: 2.4, y: 3.8, durationMin: 60, latestHour: 14, priority: 'p2', exposure: 'mixed', aerial: false },
    { ref: 'WH-105', title: 'Main St frozen curb valve', skill: 'plumber', x: -1.8, y: -1.2, durationMin: 90, latestHour: 13, priority: 'p1', exposure: 'outdoor', aerial: false },
    { ref: 'WH-106', title: 'Clinic boiler glycol top-up', skill: 'hvac', x: 0.5, y: -0.8, durationMin: 60, latestHour: 13, priority: 'p1', exposure: 'indoor', aerial: false },
    { ref: 'WH-107', title: 'Pinecrest limb off primary', skill: 'tree', x: 4.8, y: 1.6, durationMin: 80, latestHour: 14, priority: 'p1', exposure: 'outdoor', aerial: true },
    { ref: 'WH-108', title: 'Highway 9 drift cutback', skill: 'roads', x: -5.0, y: 0.4, durationMin: 110, latestHour: 13, priority: 'p1', exposure: 'outdoor', aerial: false },
    { ref: 'WH-109', title: 'Bridge deck salt & sand', skill: 'roads', x: -2.5, y: -2.8, durationMin: 70, latestHour: 13, priority: 'p1', exposure: 'outdoor', aerial: false },
    { ref: 'WH-110', title: 'Oak Ave fallen spruce clear', skill: 'tree', x: -3.2, y: 2.5, durationMin: 75, latestHour: 14, priority: 'p2', exposure: 'outdoor', aerial: false },
    { ref: 'WH-111', title: 'North feeder insulator wash', skill: 'lineworker', x: 6.0, y: 4.2, durationMin: 85, latestHour: 16, priority: 'p2', exposure: 'outdoor', aerial: true },
    { ref: 'WH-112', title: 'Depot pump house frost line', skill: 'plumber', x: -2.0, y: -2.0, durationMin: 55, latestHour: 15, priority: 'p2', exposure: 'mixed', aerial: false },
    { ref: 'WH-113', title: 'School lane culvert thaw', skill: 'roads', x: -4.2, y: -1.4, durationMin: 65, latestHour: 15, priority: 'p2', exposure: 'outdoor', aerial: false },
    { ref: 'WH-114', title: 'Cedar Park overhang trim', skill: 'tree', x: 3.9, y: 0.8, durationMin: 90, latestHour: 16, priority: 'p2', exposure: 'outdoor', aerial: true },
    { ref: 'WH-115', title: 'Meter vault sump check', skill: 'lineworker', x: 1.1, y: 3.2, durationMin: 45, latestHour: 16, priority: 'p2', exposure: 'indoor', aerial: false },
    { ref: 'WH-116', title: 'Valley Rd shoulder widening', skill: 'roads', x: -3.5, y: -3.5, durationMin: 80, latestHour: 16, priority: 'p2', exposure: 'outdoor', aerial: false },
    { ref: 'WH-117', title: 'Firehall hydrant pressure test', skill: 'plumber', x: -0.9, y: -1.5, durationMin: 50, latestHour: 17, priority: 'p2', exposure: 'outdoor', aerial: false },
    { ref: 'WH-118', title: 'West trail windthrow bucking', skill: 'tree', x: -4.0, y: 3.0, durationMin: 60, latestHour: 17, priority: 'p3', exposure: 'outdoor', aerial: false },
    { ref: 'WH-119', title: 'Switchgear relay inspection', skill: 'lineworker', x: 2.0, y: 2.0, durationMin: 45, latestHour: 18, priority: 'p3', exposure: 'indoor', aerial: false },
    { ref: 'WH-120', title: 'East loop grit replenishment', skill: 'roads', x: 2.8, y: -2.2, durationMin: 60, latestHour: 18, priority: 'p3', exposure: 'outdoor', aerial: false },
    { ref: 'WH-121', title: 'Community hall riser trace', skill: 'plumber', x: -1.2, y: 0.6, durationMin: 45, latestHour: 18, priority: 'p3', exposure: 'mixed', aerial: false },
    { ref: 'WH-122', title: 'Creek Rd brush chip & haul', skill: 'tree', x: -2.4, y: 1.9, durationMin: 55, latestHour: 19, priority: 'p3', exposure: 'outdoor', aerial: false },
    { ref: 'WH-123', title: 'South gate barrier repair', skill: 'roads', x: -0.8, y: -4.0, durationMin: 50, latestHour: 19, priority: 'p3', exposure: 'outdoor', aerial: false },
    { ref: 'WH-124', title: 'Relay shed battery check', skill: 'lineworker', x: 0.9, y: 2.7, durationMin: 40, latestHour: 19, priority: 'p3', exposure: 'indoor', aerial: false },
  ];

  const createdJobs = [];
  for (const j of jobSpecs) {
    const created = await store.repo('Job').create({
      ref: j.ref,
      title: j.title,
      skill: j.skill,
      x: j.x,
      y: j.y,
      durationMin: j.durationMin,
      latestBy: shiftIso(base, j.latestHour, 0),
      priority: j.priority,
      exposure: j.exposure,
      aerial: j.aerial,
      status: 'open',
      createdBy: disp,
    });
    createdJobs.push(created);
  }

  await store.repo('Assignment').create({
    jobId: createdJobs[2].id,
    crewId: crews[0].id,
    startAt: shiftIso(base, 10, 20),
    endAt: shiftIso(base, 11, 45),
    kind: 'override',
    reason: 'Hospital backup transfer switch is critical life-safety load; anemometer at leeward yard reads 32 km/h.',
    coSignedBy: sup,
    createdBy: disp,
  });
}
