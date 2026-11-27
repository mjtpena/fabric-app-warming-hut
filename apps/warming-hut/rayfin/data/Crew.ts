import { decimal, entity, int, role, set, text, uuid } from '@microsoft/rayfin-core';

export type CrewSkill = 'lineworker' | 'tree' | 'plumber' | 'hvac' | 'roads';
export type VehicleKind = 'bucket' | 'van' | 'truck';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.createdBy) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.createdBy),
  exclude: ['createdBy'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.createdBy) })
export class Crew {
  @uuid()
  id!: string;

  @text({ min: 3, max: 40 })
  callsign!: string;

  @text({ min: 1, max: 60 })
  depot!: string;

  @set('lineworker', 'tree', 'plumber', 'hvac', 'roads')
  skill!: CrewSkill;

  @set('bucket', 'van', 'truck')
  vehicle!: VehicleKind;

  @int({ min: 1, max: 20 })
  headcount!: number;

  @decimal()
  x!: number;

  @decimal()
  y!: number;

  @text({ max: 120 })
  createdBy!: string;
}
