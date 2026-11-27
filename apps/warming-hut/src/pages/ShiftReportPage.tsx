import { useMemo } from 'react';

import { useAsync } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  PageHeader,
  Section,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { loadHutSnapshot } from '../domain/dispatch';
import { buildDispatchPlan } from '../domain/rules';
import type { Schema } from '../model';
import { defaultShiftClockMs } from '../seed';

export function ShiftReportPage() {
  const { store } = useApp<Schema>();
  const { data, loading, error, reload } = useAsync(() => loadHutSnapshot(store), [store]);

  const plan = useMemo(() => {
    if (!data) return null;
    const nowMs =
      data.weatherHours.length > 0
        ? defaultShiftClockMs(new Date(data.weatherHours[0].hour))
        : defaultShiftClockMs(new Date());
    return buildDispatchPlan({
      crews: data.crews,
      jobs: data.jobs,
      weatherHours: data.weatherHours,
      assignments: data.assignments,
      warmupLogs: data.warmupLogs,
      nowMs,
    });
  }, [data]);

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6">
      <PageHeader
        title="Shift report"
        meta="Printable cold-stress dispatch and override summary"
        actions={<Button onClick={() => window.print()}>Print report</Button>}
      />

      <DataState state={{ data: plan ?? undefined, loading: loading && !data, error, reload }}>
        {(p) => (
          <>
            <StatStrip>
              <Stat label="Crews" value={String(data?.crews.length ?? 0)} />
              <Stat label="Jobs placed" value={String(p.slots.length)} />
              <Stat label="Jobs held" value={String(p.unplaced.length)} />
              <Stat label="Warm-ups logged" value={String(data?.warmupLogs.length ?? 0)} />
            </StatStrip>

            <Section title="Crew summary">
              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Crew</Th>
                      <Th>Skill</Th>
                      <Th numeric>Jobs</Th>
                      <Th numeric>Cold budget left</Th>
                      <Th>Status</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {p.crewStates.map((cs) => (
                      <Tr key={cs.crew.id}>
                        <Td className="font-medium">{cs.crew.callsign}</Td>
                        <Td>{cs.crew.skill}</Td>
                        <Td numeric>{cs.slots.length}</Td>
                        <Td numeric>{cs.minutesLeft}m</Td>
                        <Td>
                          <Badge tone={cs.within15Min ? 'warn' : 'ok'}>
                            {cs.within15Min ? 'Warm-up due' : 'In band'}
                          </Badge>
                        </Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>
            </Section>
          </>
        )}
      </DataState>
    </div>
  );
}
