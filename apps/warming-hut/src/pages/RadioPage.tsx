import { useState } from 'react';

import { useAsync } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  Checkbox,
  DataState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Section,
  Select,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { createJob, loadHutSnapshot } from '../domain/dispatch';
import type { CrewSkill, JobExposure, JobPriority, Schema } from '../model';
import { defaultShiftClockMs } from '../seed';

export function RadioPage() {
  const { store, me } = useApp<Schema>();
  const { data, loading, error, reload } = useAsync(() => loadHutSnapshot(store), [store]);

  const [ref, setRef] = useState('WH-125');
  const [title, setTitle] = useState('');
  const [skill, setSkill] = useState<CrewSkill>('lineworker');
  const [durationMin, setDurationMin] = useState('60');
  const [priority, setPriority] = useState<JobPriority>('p1');
  const [exposure, setExposure] = useState<JobExposure>('outdoor');
  const [aerial, setAerial] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormErr(null);
    setSaving(true);
    try {
      const baseMs =
        data && data.weatherHours.length > 0
          ? defaultShiftClockMs(new Date(data.weatherHours[0].hour))
          : defaultShiftClockMs(new Date());
      await createJob(store, me, {
        ref,
        title,
        skill,
        x: 2.5,
        y: 1.5,
        durationMin: Number(durationMin),
        latestBy: new Date(baseMs + 3 * 3600_000).toISOString(),
        priority,
        exposure,
        aerial,
      });
      setRef(`WH-${126 + (data?.jobs.length ?? 0)}`);
      setTitle('');
      await reload();
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Failed to log job.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6">
      <PageHeader title="Radio" meta="Job intake and active queue" />

      <DataState state={{ data, loading: loading && !data, error, reload }}>
        {(snap) => (
          <>
            <StatStrip>
              <Stat label="Total jobs" value={String(snap.jobs.length)} />
              <Stat label="Aerial" value={String(snap.jobs.filter((j) => j.aerial).length)} />
              <Stat label="P1 urgent" value={String(snap.jobs.filter((j) => j.priority === 'p1').length)} />
              <Stat label="Crews on shift" value={String(snap.crews.length)} />
            </StatStrip>

            <Section title="Log incoming job">
              <form onSubmit={onSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Field label="Job ref" htmlFor="job-ref">
                  <Input id="job-ref" value={ref} onChange={(e) => setRef(e.target.value)} required />
                </Field>
                <Field label="Job title" htmlFor="job-title">
                  <Input
                    id="job-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. North feeder recloser check"
                    required
                  />
                </Field>
                <Field label="Skill" htmlFor="job-skill">
                  <Select id="job-skill" value={skill} onChange={(e) => setSkill(e.target.value as CrewSkill)}>
                    <option value="lineworker">Lineworker</option>
                    <option value="tree">Tree</option>
                    <option value="plumber">Plumber</option>
                    <option value="hvac">HVAC</option>
                    <option value="roads">Roads</option>
                  </Select>
                </Field>
                <Field label="Duration (min)" htmlFor="job-dur">
                  <Input
                    id="job-dur"
                    type="number"
                    min={10}
                    max={720}
                    value={durationMin}
                    onChange={(e) => setDurationMin(e.target.value)}
                    required
                  />
                </Field>
                <Field label="Priority" htmlFor="job-prio">
                  <Select id="job-prio" value={priority} onChange={(e) => setPriority(e.target.value as JobPriority)}>
                    <option value="p1">P1 — Critical</option>
                    <option value="p2">P2 — Standard</option>
                    <option value="p3">P3 — Routine</option>
                  </Select>
                </Field>
                <Field label="Exposure" htmlFor="job-exp">
                  <Select id="job-exp" value={exposure} onChange={(e) => setExposure(e.target.value as JobExposure)}>
                    <option value="outdoor">Outdoor (100%)</option>
                    <option value="mixed">Mixed (50%)</option>
                    <option value="indoor">Indoor (0%)</option>
                  </Select>
                </Field>
                <div className="flex items-end pb-2">
                  <Checkbox checked={aerial} onChange={setAerial} label="Aerial lift required" />
                </div>
                <div className="flex items-end">
                  <Button type="submit" disabled={saving}>
                    {saving ? 'Logging…' : 'Log job'}
                  </Button>
                </div>
              </form>
              <InlineError error={formErr} />
            </Section>

            <Section title="Active job queue">
              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Ref</Th>
                      <Th>Title</Th>
                      <Th>Skill</Th>
                      <Th>Exposure</Th>
                      <Th>Priority</Th>
                      <Th numeric>Duration</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {snap.jobs.map((j) => (
                      <Tr key={j.id}>
                        <Td className="font-mono text-xs">{j.ref}</Td>
                        <Td>
                          <span className="font-medium">{j.title}</span>
                          {j.aerial && <Badge tone="warn" className="ml-2">Aerial</Badge>}
                        </Td>
                        <Td>{j.skill}</Td>
                        <Td>{j.exposure}</Td>
                        <Td>
                          <Badge tone={j.priority === 'p1' ? 'bad' : j.priority === 'p2' ? 'warn' : 'neutral'}>
                            {j.priority.toUpperCase()}
                          </Badge>
                        </Td>
                        <Td numeric>{j.durationMin}m</Td>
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
