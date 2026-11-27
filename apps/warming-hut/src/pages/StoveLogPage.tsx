import { useMemo, useState } from 'react';

import { useAsync } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Section,
  Select,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { loadHutSnapshot, recordWarmup } from '../domain/dispatch';
import { buildDispatchPlan } from '../domain/rules';
import type { Schema } from '../model';
import { defaultShiftClockMs } from '../seed';

function fmtUtc(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

export function StoveLogPage() {
  const { store, me } = useApp<Schema>();
  const { data, loading, error, reload } = useAsync(() => loadHutSnapshot(store), [store]);

  const [crewId, setCrewId] = useState('');
  const [durationMin, setDurationMin] = useState('10');
  const [note, setNote] = useState('');
  const [formErr, setFormErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const nowMs = useMemo(() => {
    if (data && data.weatherHours.length > 0) {
      return defaultShiftClockMs(new Date(data.weatherHours[0].hour));
    }
    return defaultShiftClockMs(new Date());
  }, [data]);

  const plan = useMemo(() => {
    if (!data) return null;
    return buildDispatchPlan({
      crews: data.crews,
      jobs: data.jobs,
      weatherHours: data.weatherHours,
      assignments: data.assignments,
      warmupLogs: data.warmupLogs,
      nowMs,
    });
  }, [data, nowMs]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!data) return;
    setFormErr(null);
    setSaving(true);
    try {
      await recordWarmup(store, me, {
        crewId: crewId || data.crews[0].id,
        takenAt: new Date(nowMs - Number(durationMin) * 60_000).toISOString(),
        durationMin: Number(durationMin),
        note,
      });
      setNote('');
      await reload();
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Failed to log warm-up.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6">
      <PageHeader title="Stove log" meta="Record crew warm-up breaks and reset cold budgets" />

      <DataState state={{ data: plan ?? undefined, loading: loading && !data, error, reload }}>
        {(p) => (
          <>
            <Section title="Record warm-up taken">
              <form onSubmit={onSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <Field label="Crew" htmlFor="stove-crew">
                  <Select
                    id="stove-crew"
                    value={crewId || data?.crews[0]?.id || ''}
                    onChange={(e) => setCrewId(e.target.value)}
                  >
                    {(data?.crews ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.callsign} ({c.depot})
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Duration (min)" htmlFor="stove-dur">
                  <Input
                    id="stove-dur"
                    type="number"
                    min={5}
                    max={120}
                    value={durationMin}
                    onChange={(e) => setDurationMin(e.target.value)}
                    required
                  />
                </Field>
                <Field label="Note" htmlFor="stove-note">
                  <Input
                    id="stove-note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Hut stove / cab heater"
                  />
                </Field>
                <div className="flex items-end">
                  <Button type="submit" disabled={saving}>
                    {saving ? 'Saving…' : 'Log warm-up'}
                  </Button>
                </div>
              </form>
              <InlineError error={formErr} />
            </Section>

            <Section title="Crew cold budgets">
              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Crew</Th>
                      <Th>Depot</Th>
                      <Th numeric>Work block</Th>
                      <Th numeric>Left</Th>
                      <Th>Status</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {p.crewStates.map((cs) => (
                      <Tr key={cs.crew.id}>
                        <Td className="font-medium">{cs.crew.callsign}</Td>
                        <Td>{cs.crew.depot}</Td>
                        <Td numeric>{cs.workBlockMin}m</Td>
                        <Td numeric>{cs.minutesLeft}m</Td>
                        <Td>
                          <Badge tone={cs.within15Min ? 'warn' : 'ok'}>
                            {cs.within15Min ? 'Warm-up due' : 'Clear'}
                          </Badge>
                        </Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>
            </Section>

            <Section title="Recent stove entries">
              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Time (UTC)</Th>
                      <Th>Crew</Th>
                      <Th numeric>Duration</Th>
                      <Th>Note</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {(data?.warmupLogs ?? []).slice(0, 12).map((l) => {
                      const crew = data?.crews.find((c) => c.id === l.crewId);
                      return (
                        <Tr key={l.id}>
                          <Td className="font-mono text-xs">{fmtUtc(l.takenAt)}</Td>
                          <Td>{crew?.callsign ?? '—'}</Td>
                          <Td numeric>{l.durationMin}m</Td>
                          <Td className="text-muted">{l.note ?? '—'}</Td>
                        </Tr>
                      );
                    })}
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
