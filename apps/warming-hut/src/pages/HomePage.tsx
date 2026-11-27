import { useMemo, useState } from 'react';

import { useAsync, usePolling } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  DataState,
  FloatingPanel,
  Legend,
  LensBar,
  StagePage,
  Table,
  TableWrap,
  Td,
  Th,
  TodayPanel,
  Tr,
  ViewAsSwitch,
  ViewToggle,
  type LegendItem,
  type TodayItem,
} from '@x10/shared/ui';

import { ThermometerWall, type WallLens } from '../components/ThermometerWall';
import { loadHutSnapshot } from '../domain/dispatch';
import { buildDispatchPlan } from '../domain/rules';
import type { Schema } from '../model';
import { defaultShiftClockMs } from '../seed';

const LENSES: { value: WallLens; label: string; swatch: string }[] = [
  { value: 'budget', label: 'Cold budget', swatch: 'var(--accent-9)' },
  { value: 'priority', label: 'Priority', swatch: 'var(--bad-solid)' },
  { value: 'slack', label: 'Slack', swatch: 'var(--warn-solid)' },
  { value: 'skill', label: 'Skill', swatch: 'var(--accent-11)' },
  { value: 'travel', label: 'Travel', swatch: 'var(--info-solid)' },
];

const LEGEND_ITEMS: LegendItem[] = [
  { label: '≤ 15 min to warm-up', color: 'var(--accent-9)', shape: 'dot' },
  { label: 'Warm-up knot on tag', color: 'var(--accent-11)', shape: 'line' },
  { label: 'Blocked by gust / lightning', color: 'var(--muted)', shape: 'square' },
  { label: 'Co-signed override (★)', color: 'var(--warn-solid)', shape: 'dot' },
];

function fmtUtc(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

export function HomePage() {
  const { store, me } = useApp<Schema>();
  const [view, setView] = useState<'stage' | 'list'>('stage');
  const [lens, setLens] = useState<WallLens>('budget');
  const [roleView, setRoleView] = useState<'dispatcher' | 'supervisor'>(
    me.isAdmin ? 'supervisor' : 'dispatcher',
  );
  const [focusId, setFocusId] = useState<string | null>(null);
  const [clockOffsetMin, setClockOffsetMin] = useState(0);

  const { data, loading, error, reload } = useAsync(() => loadHutSnapshot(store), [store]);
  usePolling(reload, 5000);

  const baseClockMs = useMemo(() => {
    if (data && data.weatherHours.length > 0) {
      return defaultShiftClockMs(new Date(data.weatherHours[0].hour));
    }
    return defaultShiftClockMs(new Date());
  }, [data]);

  const nowMs = baseClockMs + clockOffsetMin * 60_000;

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

  const todayItems = useMemo<TodayItem[]>(() => {
    if (!plan) return [];
    const items: TodayItem[] = [];

    for (const cs of plan.crewStates) {
      if (cs.within15Min) {
        items.push({
          id: cs.crew.id,
          title: `${cs.crew.callsign} within 15 min of warm-up`,
          meta: `${cs.minutesLeft}m left · ${cs.bandLabel}`,
          severity: 'warn',
        });
      }
    }
    for (const u of plan.unplaced.slice(0, 3)) {
      items.push({
        id: u.job.id,
        title: `${u.job.ref} ${u.job.title}`,
        meta: u.clearsAt ? `${u.reason} (clears ${fmtUtc(u.clearsAt)})` : u.reason,
        severity: 'bad',
      });
    }
    const late = plan.slots.filter((s) => s.missesLatestBy);
    for (const s of late.slice(0, 2)) {
      items.push({
        id: s.job.id,
        title: `${s.job.ref} misses latestBy`,
        meta: `${Math.abs(s.slackMin)}m late`,
        severity: 'warn',
      });
    }
    return items.slice(0, 6);
  }, [plan]);

  const focusedCrew = plan?.crewStates.find((c) => c.crew.id === focusId) ?? null;
  const focusedSlot = plan?.slots.find((s) => s.job.id === focusId) ?? null;
  const focusedUnplaced = plan?.unplaced.find((u) => u.job.id === focusId) ?? null;

  const metaLine = plan
    ? `WC ${plan.currentWcC.toFixed(1)} °C · ${plan.currentBand.workMin}m work / ${plan.currentBand.warmupMin}m warm · ${plan.slots.length} placed · ${plan.unplaced.length} held`
    : 'Loading cold-stress plan…';

  return (
    <DataState state={{ data: plan ?? undefined, loading: loading && !data, error, reload }}>
      {(p) => (
        <StagePage
          label="Warming Hut thermometer wall"
          view={view}
          title="Wall of thermometers"
          meta={metaLine}
          breadcrumb={[{ label: 'Warming Hut', onClick: () => setFocusId(null) }]}
          topRight={
            <div className="flex items-center gap-2">
              <label className="hidden sm:flex items-center gap-2 text-xs text-muted bg-surface/85 backdrop-blur px-2.5 py-1.5 rounded-md border border-border">
                <span className="font-mono">{fmtUtc(new Date(nowMs).toISOString())}</span>
                <input
                  type="range"
                  min={-180}
                  max={240}
                  step={15}
                  value={clockOffsetMin}
                  onChange={(e) => setClockOffsetMin(Number(e.target.value))}
                  aria-label="Shift clock"
                  data-testid="clock-slider"
                  className="w-24 accent-[var(--accent-9)]"
                />
              </label>
              <ViewToggle value={view} onChange={setView} stageLabel="Wall" glass={view === 'stage'} />
            </div>
          }
          lenses={<LensBar lenses={LENSES} value={lens} onChange={setLens} />}
          legend={<Legend title="Key" items={LEGEND_ITEMS} collapsible />}
          bottomRight={
            <ViewAsSwitch
              options={[
                { value: 'dispatcher', label: 'Dispatcher' },
                { value: 'supervisor', label: 'Supervisor' },
              ]}
              value={roleView}
              onChange={(v) => setRoleView(v)}
            />
          }
          side={
            <TodayPanel
              bare
              items={todayItems}
              activeId={focusId}
              onSelect={(item) => setFocusId((prev) => (prev === item.id ? null : item.id))}
            />
          }
          sideCount={todayItems.length}
          stage={
            <div className="relative h-full w-[calc(100%-var(--side-w,0px))]">
              <ThermometerWall
                plan={p}
                lens={lens}
                focusId={focusId}
                onFocusCrew={(id) => setFocusId((prev) => (prev === id ? null : id))}
                onFocusJob={(id) => setFocusId((prev) => (prev === id ? null : id))}
                roleView={roleView}
              />
              {(focusedCrew || focusedSlot || focusedUnplaced) && (
                <div className="absolute bottom-14 left-4 z-10 max-w-sm">
                  <FloatingPanel>
                    {focusedCrew && (
                      <div className="space-y-1 text-xs">
                        <div className="font-semibold text-fg flex items-center justify-between gap-3">
                          <span>{focusedCrew.crew.callsign}</span>
                          <Badge tone={focusedCrew.within15Min ? 'warn' : 'ok'}>
                            {focusedCrew.minutesLeft}m left
                          </Badge>
                        </div>
                        <div className="text-muted">
                          {focusedCrew.crew.depot} · {focusedCrew.crew.skill} · {focusedCrew.crew.vehicle} ({focusedCrew.crew.headcount} crew)
                        </div>
                        <div className="text-muted font-mono">
                          Block {focusedCrew.workBlockMin}m / Warm {focusedCrew.warmupMin}m · {focusedCrew.slots.length} assigned
                        </div>
                      </div>
                    )}
                    {focusedSlot && (
                      <div className="space-y-1 text-xs">
                        <div className="font-semibold text-fg flex items-center justify-between gap-3">
                          <span>{focusedSlot.job.ref} · {focusedSlot.job.title}</span>
                          <Badge tone={focusedSlot.kind === 'override' ? 'warn' : 'ok'}>
                            {focusedSlot.kind}
                          </Badge>
                        </div>
                        <div className="text-muted font-mono">
                          {fmtUtc(focusedSlot.startAt)}–{fmtUtc(focusedSlot.endAt)} · {focusedSlot.job.durationMin}m + {focusedSlot.warmupTotalMin}m warm-up · {focusedSlot.travelMin}m drive
                        </div>
                        {focusedSlot.reason && (
                          <div className="text-muted">Override: {focusedSlot.reason}</div>
                        )}
                      </div>
                    )}
                    {focusedUnplaced && (
                      <div className="space-y-1 text-xs">
                        <div className="font-semibold text-fg flex items-center justify-between gap-3">
                          <span>{focusedUnplaced.job.ref} · {focusedUnplaced.job.title}</span>
                          <Badge tone="bad">Held</Badge>
                        </div>
                        <div className="text-muted">{focusedUnplaced.reason}</div>
                        {focusedUnplaced.clearsAt && (
                          <div className="text-muted font-mono">Clears at {fmtUtc(focusedUnplaced.clearsAt)} UTC</div>
                        )}
                      </div>
                    )}
                  </FloatingPanel>
                </div>
              )}
            </div>
          }
          list={
            <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6">
              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Job</Th>
                      <Th>Skill</Th>
                      <Th>Crew</Th>
                      <Th>Window (UTC)</Th>
                      <Th numeric>Dur</Th>
                      <Th numeric>Warm-up</Th>
                      <Th>Status</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {p.slots.map((s) => {
                      const crew = data?.crews.find((c) => c.id === s.crewId);
                      return (
                        <Tr key={s.job.id}>
                          <Td>
                            <span className="font-mono text-xs mr-2 text-muted">{s.job.ref}</span>
                            <span className="font-medium">{s.job.title}</span>
                          </Td>
                          <Td>{s.job.skill}</Td>
                          <Td>{crew?.callsign ?? '—'}</Td>
                          <Td className="font-mono text-xs">
                            {fmtUtc(s.startAt)}–{fmtUtc(s.endAt)}
                          </Td>
                          <Td numeric>{s.job.durationMin}m</Td>
                          <Td numeric>{s.warmupTotalMin}m</Td>
                          <Td>
                            <Badge tone={s.kind === 'override' ? 'warn' : s.missesLatestBy ? 'bad' : 'ok'}>
                              {s.kind === 'override' ? 'Override' : s.missesLatestBy ? 'Late' : 'Planned'}
                            </Badge>
                          </Td>
                        </Tr>
                      );
                    })}
                    {p.unplaced.map((u) => (
                      <Tr key={u.job.id}>
                        <Td>
                          <span className="font-mono text-xs mr-2 text-muted">{u.job.ref}</span>
                          <span className="font-medium">{u.job.title}</span>
                        </Td>
                        <Td>{u.job.skill}</Td>
                        <Td>—</Td>
                        <Td className="font-mono text-xs">
                          {u.clearsAt ? `Clears ${fmtUtc(u.clearsAt)}` : 'Unplaced'}
                        </Td>
                        <Td numeric>{u.job.durationMin}m</Td>
                        <Td numeric>—</Td>
                        <Td>
                          <Badge tone="bad">{u.reason}</Badge>
                        </Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>
            </div>
          }
        />
      )}
    </DataState>
  );
}
