import { Callout, PageHeader, Section, Table, TableWrap, Td, Th, Tr } from '@x10/shared/ui';

import {
  AERIAL_GUST_LIMIT_KMH,
  BASE_TRAVEL_KMH,
  COLD_SCHEDULE,
  LIGHTNING_STANDDOWN_MIN,
  OVERRIDE_COLD_THRESHOLD_C,
  OVERRIDE_MIN_REASON_CHARS,
  SNOW_TRAVEL_FACTOR,
} from '../domain/config';

export function AboutPage() {
  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6">
      <PageHeader title="About Warming Hut" meta="Cold-stress dispatch for utility and roads crews" />

      <Section title="What it does">
        <p className="text-sm text-muted leading-relaxed">
          Warming Hut builds wind chill, warm-up breaks, aerial gust limits, and lightning stand-downs directly into
          winter storm dispatch. It plans jobs and crews&apos; work blocks — it does not rate individuals.
        </p>
      </Section>

      <Section title="Work / warm-up schedule (ACGIH-style)">
        <TableWrap>
          <Table>
            <thead>
              <Tr>
                <Th>Wind chill band</Th>
                <Th numeric>Max work block</Th>
                <Th numeric>Warm-up break</Th>
                <Th>Mode</Th>
              </Tr>
            </thead>
            <tbody>
              {COLD_SCHEDULE.map((b) => (
                <Tr key={b.id}>
                  <Td className="font-mono">{b.label}</Td>
                  <Td numeric>{b.workMin} min</Td>
                  <Td numeric>{b.warmupMin} min</Td>
                  <Td>{b.emergencyOnly ? 'Emergency only' : 'Standard'}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </TableWrap>
      </Section>

      <Section title="Operational limits">
        <ul className="list-disc pl-5 text-sm text-muted space-y-1.5">
          <li>Wind chill uses the Environment Canada / NWS formula for T ≤ 10 °C and V ≥ 5 km/h.</li>
          <li>Aerial bucket work is blocked at gusts ≥ {AERIAL_GUST_LIMIT_KMH} km/h or without a bucket truck.</li>
          <li>Outdoor work is blocked for {LIGHTNING_STANDDOWN_MIN} minutes after lightning.</li>
          <li>Travel speed is {BASE_TRAVEL_KMH} km/h, reduced to {Math.round(BASE_TRAVEL_KMH * SNOW_TRAVEL_FACTOR)} km/h ({SNOW_TRAVEL_FACTOR}×) while snowing.</li>
          <li>
            Overrides against a block or below {OVERRIDE_COLD_THRESHOLD_C} °C require a {OVERRIDE_MIN_REASON_CHARS}+ character
            reason and a different duty supervisor&apos;s co-signature.
          </li>
        </ul>
      </Section>

      <Callout tone="info" title="Operational guidance">
        Warming Hut supports the dispatch and cold-stress planning process; it is not legal, occupational-health, or
        compliance advice.
      </Callout>
    </div>
  );
}
