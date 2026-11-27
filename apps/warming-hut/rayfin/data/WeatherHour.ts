import { boolean, date, decimal, entity, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.createdBy) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.createdBy),
  exclude: ['createdBy'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.createdBy) })
export class WeatherHour {
  @uuid()
  id!: string;

  @date()
  hour!: Date;

  @decimal()
  tempC!: number;

  @decimal()
  windKmh!: number;

  @decimal()
  gustKmh!: number;

  @boolean()
  snowing!: boolean;

  @boolean()
  lightning!: boolean;

  @text({ max: 120 })
  createdBy!: string;
}
