import type { DataStore } from '@x10/shared/data';
import type { Person, Persona } from '@x10/shared/identity';

import type {
  Assignment,
  Crew,
  CrewSkill,
  Job,
  JobExposure,
  JobPriority,
  Schema,
  WarmupLog,
  WeatherHour,
} from '../model';
import { limits } from '../model';
import { validateOverrideInput } from './rules';

export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DomainError';
  }
}

export interface HutSnapshot {
  crews: Crew[];
  jobs: Job[];
  weatherHours: WeatherHour[];
  assignments: Assignment[];
  warmupLogs: WarmupLog[];
}

export async function loadHutSnapshot(store: DataStore<Schema>): Promise<HutSnapshot> {
  const [crews, jobs, weatherHours, assignments, warmupLogs] = await Promise.all([
    store.repo('Crew').list(),
    store.repo('Job').list(),
    store.repo('WeatherHour').list(),
    store.repo('Assignment').list(),
    store.repo('WarmupLog').list(),
  ]);
  return {
    crews: crews.sort((a, b) => a.callsign.localeCompare(b.callsign)),
    jobs: jobs.sort((a, b) => a.ref.localeCompare(b.ref)),
    weatherHours: weatherHours.sort((a, b) => Date.parse(a.hour) - Date.parse(b.hour)),
    assignments,
    warmupLogs: warmupLogs.sort((a, b) => Date.parse(b.takenAt) - Date.parse(a.takenAt)),
  };
}

export async function createJob(
  store: DataStore<Schema>,
  actor: Pick<Person, 'sub'>,
  input: {
    ref: string;
    title: string;
    skill: CrewSkill;
    x: number;
    y: number;
    durationMin: number;
    latestBy: string;
    priority: JobPriority;
    exposure: JobExposure;
    aerial: boolean;
  },
): Promise<Job> {
  const ref = input.ref.trim();
  const title = input.title.trim();
  if (!ref || ref.length > limits.refMax) throw new DomainError('Job ref is required (max 30 chars).');
  if (title.length < limits.titleMin || title.length > limits.titleMax) {
    throw new DomainError(`Title must be ${limits.titleMin}–${limits.titleMax} characters.`);
  }
  if (input.durationMin < 10 || input.durationMin > 720) {
    throw new DomainError('Duration must be between 10 and 720 minutes.');
  }
  return store.repo('Job').create({
    ref,
    title,
    skill: input.skill,
    x: input.x,
    y: input.y,
    durationMin: input.durationMin,
    latestBy: input.latestBy,
    priority: input.priority,
    exposure: input.exposure,
    aerial: input.aerial,
    status: 'open',
    createdBy: actor.sub,
  });
}

export async function createOverrideAssignment(
  store: DataStore<Schema>,
  dispatcher: Pick<Person, 'sub'>,
  coSigner: Pick<Persona, 'sub' | 'isAdmin'> | null,
  input: {
    jobId: string;
    crewId: string;
    startAt: string;
    endAt: string;
    reason: string;
  },
): Promise<Assignment> {
  const check = validateOverrideInput({
    reason: input.reason,
    dispatcherSub: dispatcher.sub,
    coSignedBySub: coSigner?.sub ?? null,
    isCoSignerAdmin: coSigner?.isAdmin ?? false,
  });
  if (!check.ok) {
    throw new DomainError(check.error);
  }
  return store.repo('Assignment').create({
    jobId: input.jobId,
    crewId: input.crewId,
    startAt: input.startAt,
    endAt: input.endAt,
    kind: 'override',
    reason: input.reason.trim(),
    coSignedBy: coSigner!.sub,
    createdBy: dispatcher.sub,
  });
}

export async function recordWarmup(
  store: DataStore<Schema>,
  actor: Pick<Person, 'sub'>,
  input: { crewId: string; takenAt: string; durationMin: number; note?: string },
): Promise<WarmupLog> {
  if (input.durationMin < 5 || input.durationMin > 120) {
    throw new DomainError('Warm-up duration must be 5–120 minutes.');
  }
  return store.repo('WarmupLog').create({
    crewId: input.crewId,
    takenAt: input.takenAt,
    durationMin: input.durationMin,
    note: input.note?.trim() || null,
    createdBy: actor.sub,
  });
}

export async function upsertWeatherHour(
  store: DataStore<Schema>,
  actor: Pick<Person, 'sub'>,
  input: {
    id?: string;
    hour: string;
    tempC: number;
    windKmh: number;
    gustKmh: number;
    snowing: boolean;
    lightning: boolean;
  },
): Promise<WeatherHour> {
  if (input.id) {
    return store.repo('WeatherHour').update(input.id, {
      tempC: input.tempC,
      windKmh: input.windKmh,
      gustKmh: input.gustKmh,
      snowing: input.snowing,
      lightning: input.lightning,
    });
  }
  return store.repo('WeatherHour').create({
    hour: input.hour,
    tempC: input.tempC,
    windKmh: input.windKmh,
    gustKmh: input.gustKmh,
    snowing: input.snowing,
    lightning: input.lightning,
    createdBy: actor.sub,
  });
}
