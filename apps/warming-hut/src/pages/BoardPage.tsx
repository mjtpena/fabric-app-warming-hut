import { useMemo, useState } from 'react';

import { useAsync, usePolling } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  Field,
  InlineError,
  PageHeader,
  Section,
  Select,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  TextArea,
  Th,
  Tr,
} from '@x10/shared/ui';

import { personas } from '../app.config';
import { createOverrideAssignment, loadHutSnapshot } from '../domain/dispatch';
import { buildDispatchPlan } from '../domain/rules';
import type { Schema } from '../model';
import { defaultShiftClockMs } from '../seed';

function fmtUtc(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

export function BoardPage() {
  const { store, me } = useApp<Schema>();
  const { data, loading, error, reload } = useAsync(() => loadHutSnapshot(store), [store]);
  usePolling(reload, 5000);

  const [jobId, setJobId] = useState('');
  const [crewId, setCrewId] = useState('');
  const [coSignerSub, setCoSignerSub] = useState(
    personas.find((p) => p.isAdmin && p.sub !== me.sub)?.sub ?? personas[0].sub,
  );
  const [reason, setReason] = useState('');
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

  async function onOverride(e: React.FormEvent) {
    e.preventDefault();
    if (!data || !plan) return;
    setFormErr(null);
    setSaving(true);
    try {
      const targetJobId = jobId || plan.unplaced[0]?.job.id || data.jobs[0]?.id;
      const targetCrewId = crewId || data.crews[0]?.id;
      const job = data.jobs.find((j) => j.id === targetJobId);
      const coSigner = personas.find((p) => p.sub === coSignerSub) ?? null;
      await createOverrideAssignment(store, me, coSigner, {
        jobId: targetJobId,
        crewId: targetCrewId,
        startAt: new Date(nowMs).toISOString(),
        endAt: new Date(nowMs + (job?.durationMin ?? 60) * 60_000).toISOString(),
        reason,
      });
      setReason('');
      await reload();
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Override refused.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6">
      <PageHeader title="Hut board" meta="Dispatch plan, weather blocks, and co-signed overrides" />

      <DataState state={{ data: plan ?? undefined, loading: loading && !data, error, reload }}>
        {(p) => (
          <>
            <StatStrip>
              <Stat label="Placed jobs" value={String(p.slots.length)} />
              <Stat label="Held / blocked" value={String(p.unplaced.length)} />
              <Stat label="Overrides" value={String(p.slots.filter((s) => s.kind === 'override').length)} />
              <Stat label="Wind chill" value={`${p.currentWcC.toFixed(1)} °C`} />
            </StatStrip>

            <Section title="Held and blocked jobs">
              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Job</Th>
                      <Th>Skill</Th>
                      <Th>Reason</Th>
                      <Th>Clears</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {p.unplaced.map((u) => (
                      <Tr key={u.job.id}>
                        <Td>
                          <span className="font-mono text-xs mr-2 text-muted">{u.job.ref}</span>
                          <span className="font-medium">{u.job.title}</span>
                        </Td>
                        <Td>{u.job.skill}</Td>
                        <Td>{u.reason}</Td>
                        <Td className="font-mono text-xs">{u.clearsAt ? `${fmtUtc(u.clearsAt)} UTC` : '—'}</Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>
            </Section>

            <Section title="Co-signed override">
              <form onSubmit={onOverride} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Field label="Blocked job" htmlFor="ovr-job">
                    <Select
                      id="ovr-job"
                      value={jobId || p.unplaced[0]?.job.id || ''}
                      onChange={(e) => setJobId(e.target.value)}
                    >
                      {p.unplaced.map((u) => (
                        <option key={u.job.id} value={u.job.id}>
                          {u.job.ref} — {u.job.title}
                        </option>
                      ))}
                      {(data?.jobs ?? [])
                        .filter((j) => !p.unplaced.some((u) => u.job.id === j.id))
                        .map((j) => (
                          <option key={j.id} value={j.id}>
                            {j.ref} — {j.title}
                          </option>
                        ))}
                    </Select>
                  </Field>
                  <Field label="Assign crew" htmlFor="ovr-crew">
                    <Select
                      id="ovr-crew"
                      value={crewId || data?.crews[0]?.id || ''}
                      onChange={(e) => setCrewId(e.target.value)}
                    >
                      {(data?.crews ?? []).map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.callsign} ({c.skill}, {c.vehicle})
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Co-signing supervisor" htmlFor="ovr-cosigner">
                    <Select id="ovr-cosigner" value={coSignerSub} onChange={(e) => setCoSignerSub(e.target.value)}>
                      {personas.map((pers) => (
                        <option key={pers.sub} value={pers.sub}>
                          {pers.name} ({pers.role})
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <Field label="Override reason (minimum 30 characters)" htmlFor="ovr-reason">
                  <TextArea
                    id="ovr-reason"
                    rows={2}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Document site anemometer reading, shelter mitigation, and life-safety justification…"
                  />
                </Field>
                <InlineError error={formErr} />
                <Button type="submit" disabled={saving}>
                  {saving ? 'Recording…' : 'Record co-signed override'}
                </Button>
              </form>
            </Section>

            <Section title="Active overrides">
              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Job</Th>
                      <Th>Crew</Th>
                      <Th>Co-signed by</Th>
                      <Th>Reason</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {p.slots
                      .filter((s) => s.kind === 'override')
                      .map((s) => {
                        const crew = data?.crews.find((c) => c.id === s.crewId);
                        const signer = personas.find((pers) => pers.sub === s.coSignedBy);
                        return (
                          <Tr key={s.job.id}>
                            <Td>
                              <Badge tone="warn" className="mr-2">OVR</Badge>
                              <span className="font-mono text-xs mr-1">{s.job.ref}</span>
                              {s.job.title}
                            </Td>
                            <Td>{crew?.callsign ?? '—'}</Td>
                            <Td>{signer?.name ?? s.coSignedBy ?? '—'}</Td>
                            <Td className="text-muted text-xs">{s.reason}</Td>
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
