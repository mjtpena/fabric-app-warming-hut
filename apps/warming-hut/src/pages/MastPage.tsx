import { useState } from 'react';

import { SimpleLineChart } from '@x10/shared/charts';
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
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { AERIAL_GUST_LIMIT_KMH } from '../domain/config';
import { loadHutSnapshot, upsertWeatherHour } from '../domain/dispatch';
import { windChill, workWarmupBand } from '../domain/rules';
import type { Schema } from '../model';

function fmtHour(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getUTCHours()).padStart(2, '0')}:00`;
}

export function MastPage() {
  const { store, me } = useApp<Schema>();
  const { data, loading, error, reload } = useAsync(() => loadHutSnapshot(store), [store]);

  const [selectedId, setSelectedId] = useState('');
  const [tempC, setTempC] = useState('-12');
  const [windKmh, setWindKmh] = useState('26');
  const [gustKmh, setGustKmh] = useState('48');
  const [snowing, setSnowing] = useState(true);
  const [lightning, setLightning] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!data || data.weatherHours.length === 0) return;
    setFormErr(null);
    setSaving(true);
    try {
      const target = data.weatherHours.find((w) => w.id === selectedId) ?? data.weatherHours[0];
      await upsertWeatherHour(store, me, {
        id: target.id,
        hour: target.hour,
        tempC: Number(tempC),
        windKmh: Number(windKmh),
        gustKmh: Number(gustKmh),
        snowing,
        lightning,
      });
      await reload();
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Failed to update weather hour.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6">
      <PageHeader title="Weather mast" meta="Hourly wind chill, gusts, snow, and lightning" />

      <DataState state={{ data, loading: loading && !data, error, reload }}>
        {(snap) => (
          <>
            <Section title="Wind chill & gust profile">
              <SimpleLineChart
                title="Hourly wind chill and peak gusts"
                summary="Wind chill (°C) and gust speed (km/h) across the shift"
                data={snap.weatherHours.map((w) => ({
                  hour: fmtHour(w.hour),
                  windChill: Number(windChill(w.tempC, w.windKmh).toFixed(1)),
                  gustKmh: w.gustKmh,
                }))}
                xKey="hour"
                series={[
                  { key: 'windChill', label: 'Wind chill (°C)' },
                  { key: 'gustKmh', label: 'Gust (km/h)' },
                ]}
                height={220}
              />
            </Section>

            <Section title="Update forecast hour">
              <form onSubmit={onUpdate} className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                <Field label="Hour (UTC)" htmlFor="mast-hour">
                  <Select
                    id="mast-hour"
                    value={selectedId || snap.weatherHours[0]?.id || ''}
                    onChange={(e) => {
                      const w = snap.weatherHours.find((x) => x.id === e.target.value);
                      setSelectedId(e.target.value);
                      if (w) {
                        setTempC(String(w.tempC));
                        setWindKmh(String(w.windKmh));
                        setGustKmh(String(w.gustKmh));
                        setSnowing(w.snowing);
                        setLightning(w.lightning);
                      }
                    }}
                  >
                    {snap.weatherHours.map((w) => (
                      <option key={w.id} value={w.id}>
                        {fmtHour(w.hour)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Temp (°C)" htmlFor="mast-temp">
                  <Input id="mast-temp" type="number" step="0.5" value={tempC} onChange={(e) => setTempC(e.target.value)} />
                </Field>
                <Field label="Wind (km/h)" htmlFor="mast-wind">
                  <Input id="mast-wind" type="number" value={windKmh} onChange={(e) => setWindKmh(e.target.value)} />
                </Field>
                <Field label="Gust (km/h)" htmlFor="mast-gust">
                  <Input id="mast-gust" type="number" value={gustKmh} onChange={(e) => setGustKmh(e.target.value)} />
                </Field>
                <div className="flex flex-col justify-end gap-2 pb-1">
                  <Checkbox checked={snowing} onChange={setSnowing} label="Snowing" />
                  <Checkbox checked={lightning} onChange={setLightning} label="Lightning" />
                </div>
                <div className="flex items-end">
                  <Button type="submit" disabled={saving}>
                    {saving ? 'Saving…' : 'Update hour'}
                  </Button>
                </div>
              </form>
              <InlineError error={formErr} />
            </Section>

            <Section title="Hourly table">
              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Hour (UTC)</Th>
                      <Th numeric>Temp</Th>
                      <Th numeric>Wind</Th>
                      <Th numeric>Gust</Th>
                      <Th numeric>Wind chill</Th>
                      <Th>Band</Th>
                      <Th>Hazards</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {snap.weatherHours.map((w) => {
                      const wc = windChill(w.tempC, w.windKmh);
                      const band = workWarmupBand(wc);
                      return (
                        <Tr key={w.id}>
                          <Td className="font-mono text-xs">{fmtHour(w.hour)}</Td>
                          <Td numeric>{w.tempC} °C</Td>
                          <Td numeric>{w.windKmh} km/h</Td>
                          <Td numeric>{w.gustKmh} km/h</Td>
                          <Td numeric>{wc.toFixed(1)} °C</Td>
                          <Td className="font-mono text-xs">{band.workMin}/{band.warmupMin}m</Td>
                          <Td className="space-x-1">
                            {w.gustKmh >= AERIAL_GUST_LIMIT_KMH && <Badge tone="bad">Aerial gust</Badge>}
                            {w.lightning && <Badge tone="bad">Lightning</Badge>}
                            {w.snowing && <Badge tone="neutral">Snow</Badge>}
                          </Td>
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
