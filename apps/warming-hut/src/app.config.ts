/**
 * App configuration. No React imports here: tools/seed-fabric.mjs loads this file in Node to export seed rows.
 */
import type { Persona } from '@x10/shared/identity';
import type { AppConfig } from '@x10/shared/runtime';

import { defs, type Schema } from './model';
import { seed } from './seed';

export const personas: Persona[] = [
  { sub: 'demo-supervisor', name: 'Nadia Kowalski', email: 'nadia@example.com', isAdmin: true, role: 'Duty supervisor' },
  { sub: 'demo-dispatcher', name: 'Devon Brooks', email: 'devon@example.com', isAdmin: false, role: 'Dispatcher' },
  { sub: 'demo-supervisor-2', name: 'Marcus Lind', email: 'marcus@example.com', isAdmin: true, role: 'Duty supervisor' },
];

export const config: AppConfig<Schema> = {
  appId: 'warming-hut',
  title: 'Warming Hut',
  tagline: 'Cold-Stress Dispatch',
  accent: 'ember',
  logoPaths: [
    'M12 2a3 3 0 0 0-3 3v8.17a4.5 4.5 0 1 0 6 0V5a3 3 0 0 0-3-3Z',
    'M12 17.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z',
    'M12 7v7.5',
    'M17 6h2M17 10h2',
  ],
  defs,
  personas,
  seed,
  nav: [
    { to: '/', label: 'Wall', end: true },
    { to: '/radio', label: 'Radio' },
    { to: '/board', label: 'Hut board' },
    { to: '/stove', label: 'Stove log' },
    { to: '/mast', label: 'Weather mast' },
    { to: '/shift', label: 'Shift report' },
    { to: '/about', label: 'About' },
  ],
};
