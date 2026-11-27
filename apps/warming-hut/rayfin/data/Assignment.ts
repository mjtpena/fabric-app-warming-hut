import { date, entity, role, set, text, uuid } from '@microsoft/rayfin-core';

export type AssignmentKind = 'planned' | 'override';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.createdBy) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.createdBy),
  exclude: ['createdBy'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.createdBy) })
export class Assignment {
  @uuid()
  id!: string;

  @uuid()
  jobId!: string;

  @uuid()
  crewId!: string;

  @date()
  startAt!: Date;

  @date()
  endAt!: Date;

  @set('planned', 'override')
  kind!: AssignmentKind;

  @text({ max: 300, optional: true })
  reason?: string;

  @text({ max: 120, optional: true })
  coSignedBy?: string;

  @text({ max: 120 })
  createdBy!: string;
}
