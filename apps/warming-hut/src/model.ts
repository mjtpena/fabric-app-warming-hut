import type { EntityDefs } from '@x10/shared/data';
import { AppMarkerDef, PersonDef, type AppMarker, type Person } from '@x10/shared/identity';

export type CrewSkill = 'lineworker' | 'tree' | 'plumber' | 'hvac' | 'roads';
export type VehicleKind = 'bucket' | 'van' | 'truck';
export type JobPriority = 'p1' | 'p2' | 'p3';
export type JobExposure = 'outdoor' | 'mixed' | 'indoor';
export type JobStatus = 'open' | 'assigned' | 'done' | 'deferred';
export type AssignmentKind = 'planned' | 'override';

export const limits = {
  callsignMin: 3,
  callsignMax: 40,
  depotMax: 60,
  refMax: 30,
  titleMin: 3,
  titleMax: 100,
  reasonMin: 30,
  reasonMax: 300,
  noteMax: 200,
} as const;

export interface Crew {
  id: string;
  callsign: string;
  depot: string;
  skill: CrewSkill;
  vehicle: VehicleKind;
  headcount: number;
  x: number;
  y: number;
  createdBy: string;
}

export interface Job {
  id: string;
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
  status: JobStatus;
  createdBy: string;
}

export interface WeatherHour {
  id: string;
  hour: string;
  tempC: number;
  windKmh: number;
  gustKmh: number;
  snowing: boolean;
  lightning: boolean;
  createdBy: string;
}

export interface Assignment {
  id: string;
  jobId: string;
  crewId: string;
  startAt: string;
  endAt: string;
  kind: AssignmentKind;
  reason: string | null;
  coSignedBy: string | null;
  createdBy: string;
}

export interface WarmupLog {
  id: string;
  crewId: string;
  takenAt: string;
  durationMin: number;
  note: string | null;
  createdBy: string;
}

export type Schema = {
  Person: Person;
  AppMarker: AppMarker;
  Crew: Crew;
  Job: Job;
  WeatherHour: WeatherHour;
  Assignment: Assignment;
  WarmupLog: WarmupLog;
};

export const defs: EntityDefs<Schema> = {
  Person: PersonDef,
  AppMarker: AppMarkerDef,
  Crew: {
    name: 'Crew',
    fields: {
      id: 'uuid',
      callsign: 'text',
      depot: 'text',
      skill: 'set',
      vehicle: 'set',
      headcount: 'int',
      x: 'decimal',
      y: 'decimal',
      createdBy: 'text',
    },
  },
  Job: {
    name: 'Job',
    fields: {
      id: 'uuid',
      ref: 'text',
      title: 'text',
      skill: 'set',
      x: 'decimal',
      y: 'decimal',
      durationMin: 'int',
      latestBy: 'date',
      priority: 'set',
      exposure: 'set',
      aerial: 'bool',
      status: 'set',
      createdBy: 'text',
    },
  },
  WeatherHour: {
    name: 'WeatherHour',
    fields: {
      id: 'uuid',
      hour: 'date',
      tempC: 'decimal',
      windKmh: 'decimal',
      gustKmh: 'decimal',
      snowing: 'bool',
      lightning: 'bool',
      createdBy: 'text',
    },
  },
  Assignment: {
    name: 'Assignment',
    fields: {
      id: 'uuid',
      jobId: 'uuid',
      crewId: 'uuid',
      startAt: 'date',
      endAt: 'date',
      kind: 'set',
      reason: 'text',
      coSignedBy: 'text',
      createdBy: 'text',
    },
  },
  WarmupLog: {
    name: 'WarmupLog',
    fields: {
      id: 'uuid',
      crewId: 'uuid',
      takenAt: 'date',
      durationMin: 'int',
      note: 'text',
      createdBy: 'text',
    },
  },
};
