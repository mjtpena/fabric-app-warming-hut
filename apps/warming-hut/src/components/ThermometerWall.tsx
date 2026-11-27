import { useMemo } from 'react';

import { useReducedMotion, useThemeColors } from '@x10/shared/ui';

import type { CrewColdState, DispatchPlan, PlannedSlot, UnplacedJob } from '../domain/rules';
import type { CrewSkill } from '../model';

export type WallLens = 'budget' | 'priority' | 'slack' | 'skill' | 'travel';

interface ThermometerWallProps {
  plan: DispatchPlan;
  lens: WallLens;
  focusId: string | null;
  onFocusCrew: (crewId: string) => void;
  onFocusJob: (jobId: string) => void;
  roleView: 'dispatcher' | 'supervisor';
}

const SKILL_LABEL: Record<CrewSkill, string> = {
  lineworker: 'Line',
  tree: 'Tree',
  plumber: 'Plumb',
  hvac: 'HVAC',
  roads: 'Roads',
};

function fmtTime(iso: string): string {
  const d = new Date(iso);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function ThermometerWall({
  plan,
  lens,
  focusId,
  onFocusCrew,
  onFocusJob,
  roleView,
}: ThermometerWallProps) {
  const colors = useThemeColors();
  const reduced = useReducedMotion();

  const isDark = colors.dark;
  const wallBg = isDark ? '#181310' : '#f4ede4';
  const plankStroke = isDark ? '#261e19' : '#e4d8c8';
  const brass = isDark ? '#c49a5a' : '#9a7238';
  const glassFill = isDark ? 'rgba(255,250,242,0.08)' : 'rgba(255,255,255,0.62)';
  const glassStroke = isDark ? 'rgba(255,244,230,0.28)' : 'rgba(92,70,48,0.32)';
  const ink = isDark ? '#f5ede4' : '#261c15';
  const mutedInk = isDark ? '#b8a898' : '#6c5a4b';
  const tagPaper = isDark ? '#2a221d' : '#fbf6ee';
  const tagBorder = isDark ? '#4a3c32' : '#c9b8a3';
  const emberBright = isDark ? '#f97316' : '#d9480f';
  const emberWarm = isDark ? '#fb923c' : '#ea580c';
  const coldBlue = isDark ? '#60a5fa' : '#2563eb';
  const slateTone = isDark ? '#94a3b8' : '#475569';
  const amberWarn = isDark ? '#fbbf24' : '#b45309';

  const W = 1040;
  const H = 620;
  const tubeTop = 76;
  const tubeHeight = 205;
  const bulbY = tubeTop + tubeHeight + 14;
  const hookY = bulbY + 26;

  const skillColor = useMemo<Record<CrewSkill, string>>(
    () => ({
      lineworker: emberBright,
      tree: amberWarn,
      plumber: coldBlue,
      hvac: slateTone,
      roads: isDark ? '#c084fc' : '#7c3aed',
    }),
    [emberBright, amberWarn, coldBlue, slateTone, isDark],
  );

  function mercuryColor(cs: CrewColdState): string {
    if (lens === 'skill') return skillColor[cs.crew.skill];
    if (cs.within15Min) return emberBright;
    return isDark ? '#f59e0b' : '#c2410c';
  }

  function tagAccent(slot: PlannedSlot): string {
    if (slot.kind === 'override') return amberWarn;
    if (lens === 'priority') {
      return slot.job.priority === 'p1' ? emberBright : slot.job.priority === 'p2' ? amberWarn : slateTone;
    }
    if (lens === 'slack') {
      return slot.missesLatestBy ? emberBright : slot.slackMin < 45 ? amberWarn : coldBlue;
    }
    if (lens === 'skill') return skillColor[slot.job.skill];
    if (lens === 'travel') return slot.travelMin >= 20 ? emberWarm : coldBlue;
    return slot.warmups > 0 ? emberWarm : brass;
  }

  const crewCount = Math.max(1, plan.crewStates.length);
  const leftMargin = 128;
  const rightMargin = 48;
  const spacing = (W - leftMargin - rightMargin) / crewCount;

  const blockedJobs: UnplacedJob[] = plan.unplaced;

  return (
    <div className="w-full h-full flex items-center justify-center px-3 pt-16 pb-14 sm:px-5 select-none">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-full max-w-[1160px] max-h-[680px] drop-shadow-sm"
        role="img"
        aria-label="Warming Hut wall of crew thermometers and hanging job tags"
        data-testid="thermometer-wall"
      >
        <defs>
          {/* Stove ember radial glow from left edge */}
          <radialGradient id="stove-glow" cx="4%" cy="72%" r="48%">
            <stop offset="0%" stopColor={emberBright} stopOpacity={isDark ? 0.32 : 0.22} />
            <stop offset="55%" stopColor={emberWarm} stopOpacity={isDark ? 0.1 : 0.07} />
            <stop offset="100%" stopColor={wallBg} stopOpacity="0" />
          </radialGradient>
          <linearGradient id="glass-shine" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
            <stop offset="35%" stopColor="#ffffff" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.08" />
          </linearGradient>
          <pattern id="blocked-stripe" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="8" height="8" fill={isDark ? '#1c1512' : '#3a2d24'} />
            <line x1="0" y1="0" x2="0" y2="8" stroke={emberBright} strokeWidth="2.5" strokeOpacity="0.6" />
          </pattern>
        </defs>

        {/* Timber hut back wall */}
        <rect x="0" y="0" width={W} height={H} rx="14" fill={wallBg} />
        {Array.from({ length: 12 }).map((_, i) => (
          <line
            key={i}
            x1="0"
            y1={i * 52 + 24}
            x2={W}
            y2={i * 52 + 24}
            stroke={plankStroke}
            strokeWidth="1.5"
          />
        ))}
        <rect x="0" y="0" width={W} height={H} rx="14" fill="url(#stove-glow)" />

        {/* Cast-iron stove silhouette at left edge */}
        <g opacity={isDark ? 0.85 : 0.72}>
          <rect x="14" y="348" width="54" height="145" rx="6" fill={isDark ? '#110d0b' : '#332922'} stroke={brass} strokeWidth="1.2" />
          <rect x="33" y="210" width="16" height="140" fill={isDark ? '#110d0b' : '#332922'} />
          <rect x="24" y="378" width="34" height="36" rx="4" fill={emberBright} opacity={reduced ? 0.7 : 0.85}>
            {!reduced && (
              <animate attributeName="opacity" values="0.68;0.92;0.74;0.88;0.68" dur="4.2s" repeatCount="indefinite" />
            )}
          </rect>
          <text x="41" y="512" textAnchor="middle" fill={mutedInk} fontSize="10" fontFamily="monospace">
            STOVE
          </text>
        </g>

        {/* Left wind-chill band glass scale */}
        <g>
          <text x="92" y="58" textAnchor="end" fill={mutedInk} fontSize="10" fontFamily="monospace">
            WC BAND
          </text>
          {[
            { y: tubeTop + 10, label: '≥ −15°', sub: '120/15' },
            { y: tubeTop + 56, label: '−25°', sub: '75/10' },
            { y: tubeTop + 104, label: '−35°', sub: '55/10' },
            { y: tubeTop + 152, label: '−45°', sub: '40/10' },
            { y: tubeTop + 196, label: '< −45°', sub: 'EMERG' },
          ].map((tick) => (
            <g key={tick.label}>
              <line x1="98" y1={tick.y} x2="112" y2={tick.y} stroke={brass} strokeWidth="1.2" />
              <text x="94" y={tick.y + 3} textAnchor="end" fill={ink} fontSize="10" fontFamily="monospace">
                {tick.label}
              </text>
              <text x="94" y={tick.y + 13} textAnchor="end" fill={mutedInk} fontSize="8.5" fontFamily="monospace">
                {tick.sub}
              </text>
            </g>
          ))}
          {/* 15-minute warm-up threshold guide line across all tubes */}
          <line
            x1="114"
            y1={tubeTop + tubeHeight - (15 / Math.max(20, plan.currentBand.workMin)) * tubeHeight}
            x2={W - 24}
            y2={tubeTop + tubeHeight - (15 / Math.max(20, plan.currentBand.workMin)) * tubeHeight}
            stroke={emberBright}
            strokeWidth="1"
            strokeDasharray="4 4"
            opacity="0.55"
          />
          <text
            x={W - 26}
            y={tubeTop + tubeHeight - (15 / Math.max(20, plan.currentBand.workMin)) * tubeHeight - 5}
            textAnchor="end"
            fill={emberBright}
            fontSize="9.5"
            fontFamily="monospace"
          >
            15m WARM-UP LINE
          </text>
        </g>

        {/* Crew Thermometers + Hanging Job Tags */}
        {plan.crewStates.map((cs, idx) => {
          const cx = leftMargin + idx * spacing + spacing * 0.5;
          const fillRatio = Math.max(0.04, Math.min(1, cs.minutesLeft / Math.max(1, cs.workBlockMin)));
          const mercuryH = fillRatio * (tubeHeight - 8);
          const mercuryY = tubeTop + tubeHeight - mercuryH;
          const mColor = mercuryColor(cs);
          const isFocused = focusId === cs.crew.id || cs.slots.some((s) => s.job.id === focusId);

          let tagCursorY = hookY + 14;

          return (
            <g key={cs.crew.id} data-testid={`crew-thermometer-${cs.crew.callsign}`}>
              {/* Subtle focus highlight */}
              {isFocused && (
                <rect
                  x={cx - 46}
                  y={32}
                  width={92}
                  height={H - 46}
                  rx="10"
                  fill={emberBright}
                  opacity={isDark ? 0.1 : 0.08}
                  stroke={emberBright}
                  strokeWidth="1.2"
                />
              )}

              {/* Crew header */}
              <g className="cursor-pointer" onClick={() => onFocusCrew(cs.crew.id)}>
                <text x={cx} y="48" textAnchor="middle" fill={ink} fontSize="12" fontWeight="600">
                  {cs.crew.callsign}
                </text>
                <text x={cx} y="62" textAnchor="middle" fill={mutedInk} fontSize="9.5" fontFamily="monospace">
                  {SKILL_LABEL[cs.crew.skill]} · {cs.crew.vehicle}
                </text>

                {/* Brass brackets */}
                <rect x={cx - 14} y={tubeTop + 28} width="28" height="4" rx="2" fill={brass} opacity="0.7" />
                <rect x={cx - 14} y={tubeTop + tubeHeight - 28} width="28" height="4" rx="2" fill={brass} opacity="0.7" />

                {/* Glass tube */}
                <rect
                  x={cx - 10}
                  y={tubeTop}
                  width="20"
                  height={tubeHeight}
                  rx="10"
                  fill={glassFill}
                  stroke={glassStroke}
                  strokeWidth="1.4"
                />

                {/* Mercury column */}
                <rect
                  x={cx - 6}
                  y={mercuryY}
                  width="12"
                  height={mercuryH + 10}
                  rx="6"
                  fill={mColor}
                />

                {/* Glass highlight overlay */}
                <rect x={cx - 10} y={tubeTop} width="20" height={tubeHeight} rx="10" fill="url(#glass-shine)" />

                {/* Mercury bulb */}
                {cs.within15Min && !reduced && (
                  <circle cx={cx} cy={bulbY} r="19" fill={emberBright} opacity="0.22">
                    <animate attributeName="r" values="17;22;17" dur="2.4s" repeatCount="indefinite" />
                  </circle>
                )}
                <circle cx={cx} cy={bulbY} r="15" fill={mColor} stroke={glassStroke} strokeWidth="1.4" />
                <text
                  x={cx}
                  y={bulbY + 4}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="10.5"
                  fontWeight="700"
                  fontFamily="monospace"
                >
                  {cs.minutesLeft}m
                </text>
              </g>

              {/* Brass hook */}
              <path
                d={`M ${cx} ${bulbY + 15} L ${cx} ${hookY} Q ${cx} ${hookY + 7} ${cx + 5} ${hookY + 7}`}
                fill="none"
                stroke={brass}
                strokeWidth="2"
                strokeLinecap="round"
              />

              {/* Hanging job tags in assignment order */}
              {cs.slots.slice(0, 3).map((slot) => {
                const tagH = Math.max(36, Math.min(64, Math.round(slot.job.durationMin * 0.52)));
                const y = tagCursorY;
                tagCursorY += tagH + 8;
                const accent = tagAccent(slot);
                const slotFocused = focusId === slot.job.id;

                return (
                  <g
                    key={slot.job.id}
                    className="cursor-pointer"
                    onClick={() => onFocusJob(slot.job.id)}
                    data-testid={`job-tag-${slot.job.ref}`}
                  >
                    {/* String */}
                    <line x1={cx} y1={y - 8} x2={cx} y2={y + 4} stroke={brass} strokeWidth="1.2" />
                    {/* Tag card */}
                    <rect
                      x={cx - 41}
                      y={y}
                      width="82"
                      height={tagH}
                      rx="5"
                      fill={tagPaper}
                      stroke={slotFocused ? emberBright : tagBorder}
                      strokeWidth={slotFocused ? 2 : 1.1}
                    />
                    {/* Left accent bar */}
                    <rect x={cx - 41} y={y} width="4.5" height={tagH} rx="2" fill={accent} />
                    {/* Brass eyelet */}
                    <circle cx={cx} cy={y + 6} r="2.2" fill={wallBg} stroke={brass} strokeWidth="1" />

                    {/* Warm-up knot near bottom of tag */}
                    {slot.warmups > 0 && (
                      <g>
                        <line
                          x1={cx - 35}
                          y1={y + tagH - 7}
                          x2={cx + 37}
                          y2={y + tagH - 7}
                          stroke={emberWarm}
                          strokeWidth="1.4"
                          strokeDasharray="3 2"
                        />
                        <circle cx={cx + 30} cy={y + tagH - 7} r="2.8" fill={emberWarm} />
                      </g>
                    )}

                    <text x={cx - 33} y={y + 18} fill={ink} fontSize="9.5" fontWeight="600" fontFamily="monospace">
                      {slot.job.ref}
                      {slot.kind === 'override' ? ' ★' : ''}
                    </text>
                    <text x={cx - 33} y={y + 30} fill={mutedInk} fontSize="8.5" fontFamily="monospace">
                      {lens === 'travel'
                        ? `${slot.travelMin}m drive`
                        : lens === 'slack'
                          ? `${slot.slackMin >= 0 ? '+' : ''}${slot.slackMin}m`
                          : `${slot.job.durationMin}m${slot.warmups > 0 ? `+${slot.warmupTotalMin}` : ''}`}
                    </text>
                    {roleView === 'supervisor' && slot.kind === 'override' && (
                      <text x={cx + 35} y={y + 18} textAnchor="end" fill={amberWarn} fontSize="8" fontFamily="monospace">
                        OVR
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* Blocked / Unplaced rail at bottom */}
        {blockedJobs.length > 0 && (
          <g transform={`translate(${leftMargin}, ${H - 86})`}>
            <text x="0" y="10" fill={mutedInk} fontSize="10" fontWeight="600" fontFamily="monospace">
              HELD / BLOCKED TAGS ({blockedJobs.length})
            </text>
            {blockedJobs.slice(0, 5).map((u, i) => {
              const bx = i * 174;
              const isSel = focusId === u.job.id;
              return (
                <g
                  key={u.job.id}
                  transform={`translate(${bx}, 18)`}
                  className="cursor-pointer"
                  onClick={() => onFocusJob(u.job.id)}
                  data-testid={`blocked-tag-${u.job.ref}`}
                >
                  <rect
                    x="0"
                    y="0"
                    width="164"
                    height="56"
                    rx="6"
                    fill={tagPaper}
                    stroke={isSel ? emberBright : tagBorder}
                    strokeWidth={isSel ? 2 : 1.1}
                  />
                  {/* Dark band across blocked tag */}
                  <rect x="0" y="22" width="164" height="12" fill="url(#blocked-stripe)" />
                  <text x="8" y="15" fill={ink} fontSize="10" fontWeight="700" fontFamily="monospace">
                    {u.job.ref} · {u.job.aerial ? 'AERIAL' : u.job.skill.toUpperCase()}
                  </text>
                  <text x="8" y="47" fill={mutedInk} fontSize="8.5" fontFamily="monospace">
                    {u.clearsAt ? `Clears ${fmtTime(u.clearsAt)} UTC` : u.kind === 'no-skill' ? 'No skilled crew' : 'Blocked'}
                  </text>
                </g>
              );
            })}
          </g>
        )}
      </svg>
    </div>
  );
}
