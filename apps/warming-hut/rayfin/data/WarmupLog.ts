import { date, entity, int, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.createdBy) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.createdBy),
  exclude: ['createdBy'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.createdBy) })
export class WarmupLog {
  @uuid()
  id!: string;

  @uuid()
  crewId!: string;

  @date()
  takenAt!: Date;

  @int({ min: 5, max: 120 })
  durationMin!: number;

  @text({ max: 200, optional: true })
  note?: string;

  @text({ max: 120 })
  createdBy!: string;
}
