export interface ColdBand {
  id: string;
  label: string;
  minWcC: number | null; // inclusive lower bound, null for < -45
  maxWcC: number | null; // exclusive upper bound, null for >= -15
  workMin: number;
  warmupMin: number;
  emergencyOnly: boolean;
}

export const COLD_SCHEDULE: readonly ColdBand[] = [
  { id: 'mild', label: '≥ −15 °C', minWcC: -15, maxWcC: null, workMin: 120, warmupMin: 15, emergencyOnly: false },
  { id: 'cold', label: '−15 to −25 °C', minWcC: -25, maxWcC: -15, workMin: 75, warmupMin: 10, emergencyOnly: false },
  { id: 'bitter', label: '−25 to −35 °C', minWcC: -35, maxWcC: -25, workMin: 55, warmupMin: 10, emergencyOnly: false },
  { id: 'severe', label: '−35 to −45 °C', minWcC: -45, maxWcC: -35, workMin: 40, warmupMin: 10, emergencyOnly: false },
  { id: 'extreme', label: '< −45 °C', minWcC: null, maxWcC: -45, workMin: 20, warmupMin: 15, emergencyOnly: true },
] as const;

export const AERIAL_GUST_LIMIT_KMH = 40;
export const LIGHTNING_STANDDOWN_MIN = 30;
export const BASE_TRAVEL_KMH = 40;
export const SNOW_TRAVEL_FACTOR = 0.65;
export const OVERRIDE_COLD_THRESHOLD_C = -35;
export const OVERRIDE_MIN_REASON_CHARS = 30;
export const WARMUP_ALERT_MIN = 15;
export const EXPOSURE_FACTOR = {
  outdoor: 1.0,
  mixed: 0.5,
  indoor: 0.0,
} as const;
