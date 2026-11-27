import { boolean, date, decimal, entity, int, role, set, text, uuid } from '@microsoft/rayfin-core';

import type { CrewSkill } from './Crew.js';

export type JobPriority = 'p1' | 'p2' | 'p3';
export type JobExposure = 'outdoor' | 'mixed' | 'indoor';
export type JobStatus = 'open' | 'assigned' | 'done' | 'deferred';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.createdBy) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.createdBy),
  exclude: ['createdBy'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.createdBy) })
export class Job {
  @uuid()
  id!: string;

  @text({ min: 1, max: 30 })
  ref!: string;

  @text({ min: 3, max: 100 })
  title!: string;

  @set('lineworker', 'tree', 'plumber', 'hvac', 'roads')
  skill!: CrewSkill;

  @decimal()
  x!: number;

  @decimal()
  y!: number;

  @int({ min: 10, max: 720 })
  durationMin!: number;

  @date()
  latestBy!: Date;

  @set('p1', 'p2', 'p3')
  priority!: JobPriority;

  @set('outdoor', 'mixed', 'indoor')
  exposure!: JobExposure;

  @boolean()
  aerial!: boolean;

  @set('open', 'assigned', 'done', 'deferred')
  status!: JobStatus;

  @text({ max: 120 })
  createdBy!: string;
}
