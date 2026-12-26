import React, { useEffect, useMemo, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { useFitness } from '../context/FitnessContext';
import {
  getExerciseHistorySeries,
  getWeeklyVolumeSeries,
  kgToDisplay,
} from '../utils/metrics';

type ChartMode = 'volume' | 'exercise';
type LiftMetric = 'e1rm' | 'maxWeight';

interface ChartPoint {
  key: string;
  label: string;
  subLabel: string;
  value: number;
  detail: string;
}

export const VolumeChart: React.FC = () => {
  const { state } = useFitness();
  const unit = state.settings.weightUnit;
  const [mode, setMode] = useState<ChartMode>('volume');
  const [liftMetric, setLiftMetric] = useState<LiftMetric>('e1rm');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  // Exercises that actually appear in logged sessions
  const loggedExercises = useMemo(() => {
    const counts = new Map<string, number>();
    for (const session of state.sessions) {
      for (const ex of session.exercises) {
        if (ex.sets.some((s) => s.completed && !s.isWarmup && s.weightKg > 0)) {
          counts.set(ex.exerciseId, (counts.get(ex.exerciseId) ?? 0) + 1);
        }
      }
    }
    return state.exercises
      .filter((e) => counts.has(e.id))
      .sort((a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0));
  }, [state.sessions, state.exercises]);

  const [selectedExerciseId, setSelectedExerciseId] = useState<string>('');

  useEffect(() => {
    if (
      loggedExercises.length > 0 &&
      !loggedExercises.some((e) => e.id === selectedExerciseId)
    ) {
      setSelectedExerciseId(loggedExercises[0].id);
    }
  }, [loggedExercises, selectedExerciseId]);

  const points: ChartPoint[] = useMemo(() => {
    if (mode === 'volume') {
      const weekly = getWeeklyVolumeSeries(state.sessions, unit, 8);
      return weekly.map((w) => ({
        key: w.weekKey,
        label: w.label,
        subLabel: w.rangeLabel,
        value: w.volumeDisplay,
        detail: `${w.workoutCount} workout${w.workoutCount === 1 ? '' : 's'} • ${w.setsCount} sets`,
      }));
    }

    if (!selectedExerciseId) return [];
    const series = getExerciseHistorySeries(state.sessions, selectedExerciseId);
    return series.slice(-10).map((pt) => {
      const value =
        liftMetric === 'e1rm'
          ? kgToDisplay(pt.estimated1RMKg, unit)
          : kgToDisplay(pt.maxWeightKg, unit);
      return {
        key: pt.sessionId,
        label: pt.label,
        subLabel: pt.sessionName,
        value,
        detail: `Best: ${kgToDisplay(pt.maxWeightKg, unit)} ${unit} × ${pt.bestReps} reps`,
      };
    });
  }, [mode, state.sessions, unit, selectedExerciseId, liftMetric]);

  useEffect(() => {
    if (points.length > 0) {
      setActiveIndex(points.length - 1);
    } else {
      setActiveIndex(null);
    }
  }, [points.length, mode, selectedExerciseId, liftMetric]);

  const accentColor = mode === 'volume' ? '#F97316' : '#FFFFFF';
  const accentBgClass =
    mode === 'volume' ? 'bg-orange-500/15 text-orange-400' : 'bg-white/10 text-white';

  // SVG Layout dimensions
  const width = 640;
  const height = 220;
  const padLeft = 48;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = useMemo(() => {
    const rawMax = Math.max(...points.map((p) => p.value), 0);
    return rawMax > 0 ? rawMax * 1.15 : 100;
  }, [points]);

  const coords = useMemo(() => {
    if (points.length === 0) return [];
    return points.map((pt, idx) => {
      const x =
        points.length === 1
          ? padLeft + plotW / 2
          : padLeft + (idx / (points.length - 1)) * plotW;
      const y = padTop + plotH - (pt.value / maxVal) * plotH;
      return { x, y, pt, idx };
    });
  }, [points, maxVal, plotW, plotH]);

  const linePath = useMemo(() => {
    if (coords.length === 0) return '';
    return coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  }, [coords]);

  const areaPath = useMemo(() => {
    if (coords.length === 0) return '';
    const first = coords[0];
    const last = coords[coords.length - 1];
    const baselineY = padTop + plotH;
    return `${linePath} L ${last.x.toFixed(1)} ${baselineY} L ${first.x.toFixed(1)} ${baselineY} Z`;
  }, [coords, linePath, plotH]);

  const highlighted = activeIndex !== null && coords[activeIndex] ? coords[activeIndex] : null;

  const yTicks = [0, 0.5, 1].map((ratio) => {
    const val = Math.round(maxVal * ratio);
    const y = padTop + plotH - ratio * plotH;
    const label = val >= 1000 ? `${(val / 1000).toFixed(val >= 10000 ? 0 : 1)}k` : `${val}`;
    return { val, y, label };
  });

  return (
    <section className="rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-4 sm:p-5">
      {/* Header Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${accentBgClass}`}>
            <TrendingUp className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white sm:text-base">
              {mode === 'volume' ? 'Weekly Volume Progression' : 'Exercise Strength Progression'}
            </h2>
            <p className="text-xs text-neutral-400">
              {mode === 'volume'
                ? `Total tonnage (${unit}) across last 8 weeks`
                : `Estimated 1RM & top weight (${unit}) over sessions`}
            </p>
          </div>
        </div>

        {/* Mode Toggle */}
        <div className="flex items-center gap-1 rounded-xl border border-neutral-800 bg-black p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMode('volume')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              mode === 'volume'
                ? 'bg-orange-500 text-black'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Volume
          </button>
          <button
            type="button"
            onClick={() => setMode('exercise')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              mode === 'exercise'
                ? 'bg-white text-black'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Lift Trend
          </button>
        </div>
      </div>

      {/* Sub-controls for Exercise Mode */}
      {mode === 'exercise' && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select
            value={selectedExerciseId}
            onChange={(e) => setSelectedExerciseId(e.target.value)}
            disabled={loggedExercises.length === 0}
            className="min-w-0 flex-1 rounded-xl border border-neutral-700 bg-black px-3 py-2 text-xs font-medium text-white focus:border-orange-500 focus:outline-none sm:max-w-xs"
            aria-label="Select exercise for progression chart"
          >
            {loggedExercises.length === 0 ? (
              <option value="">No logged lifts yet</option>
            ) : (
              loggedExercises.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name}
                </option>
              ))
            )}
          </select>

          <div className="flex rounded-xl border border-neutral-800 bg-black p-1">
            <button
              type="button"
              onClick={() => setLiftMetric('e1rm')}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                liftMetric === 'e1rm' ? 'bg-orange-500 text-black' : 'text-neutral-400'
              }`}
            >
              Est. 1RM
            </button>
            <button
              type="button"
              onClick={() => setLiftMetric('maxWeight')}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                liftMetric === 'maxWeight' ? 'bg-orange-500 text-black' : 'text-neutral-400'
              }`}
            >
              Max Weight
            </button>
          </div>
        </div>
      )}

      {/* Selected Point Summary Banner */}
      {highlighted ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-800 bg-black px-3.5 py-2">
          <div>
            <span className="text-xs font-semibold text-neutral-200">{highlighted.pt.subLabel}</span>
            <span className="ml-2 text-xs text-neutral-500">• {highlighted.pt.detail}</span>
          </div>
          <div className="tabular-nums text-sm font-extrabold" style={{ color: accentColor }}>
            {highlighted.pt.value.toLocaleString()} {unit}
          </div>
        </div>
      ) : null}

      {/* Chart Area */}
      {points.length === 0 || points.every((p) => p.value === 0) ? (
        <div className="mt-4 flex h-44 items-center justify-center rounded-xl border border-dashed border-neutral-800 bg-black text-center text-sm text-neutral-400">
          Log a workout to see your progression curve here.
        </div>
      ) : (
        <div className="mt-3 w-full">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-52 w-full overflow-visible select-none sm:h-56"
            role="img"
            aria-label="Progression chart"
          >
            {/* Horizontal Gridlines & Y Labels */}
            {yTicks.map((t, i) => (
              <g key={i}>
                <line
                  x1={padLeft}
                  y1={t.y}
                  x2={width - padRight}
                  y2={t.y}
                  stroke="#262626"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={t.y + 4}
                  textAnchor="end"
                  className="fill-neutral-500 text-[11px] tabular-nums"
                >
                  {t.label}
                </text>
              </g>
            ))}

            {/* Solid flat area fill (no gradient) */}
            {coords.length > 1 && (
              <path d={areaPath} fill={accentColor} fillOpacity="0.1" />
            )}

            {/* Line */}
            {coords.length > 1 && (
              <path
                d={linePath}
                fill="none"
                stroke={accentColor}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Vertical Guide on Highlight */}
            {highlighted && (
              <line
                x1={highlighted.x}
                y1={padTop}
                x2={highlighted.x}
                y2={padTop + plotH}
                stroke={accentColor}
                strokeOpacity="0.35"
                strokeDasharray="3 3"
                strokeWidth="1.5"
              />
            )}

            {/* Interactive Hit Columns & Dots */}
            {coords.map((c) => {
              const isSelected = c.idx === activeIndex;
              const colWidth = coords.length > 1 ? plotW / coords.length : plotW;
              return (
                <g
                  key={c.pt.key}
                  className="cursor-pointer"
                  onMouseEnter={() => setActiveIndex(c.idx)}
                  onClick={() => setActiveIndex(c.idx)}
                >
                  {/* Invisible wider touch/hover target */}
                  <rect
                    x={c.x - colWidth / 2}
                    y={padTop}
                    width={colWidth}
                    height={plotH + padBottom}
                    fill="transparent"
                  />

                  {/* Data Point */}
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={isSelected ? 6 : 4}
                    fill={isSelected ? accentColor : '#0D0D0D'}
                    stroke={accentColor}
                    strokeWidth={isSelected ? 2.5 : 2}
                  />

                  {/* X-axis label */}
                  <text
                    x={c.x}
                    y={height - 8}
                    textAnchor="middle"
                    className={`text-[11px] ${
                      isSelected ? 'fill-white font-semibold' : 'fill-neutral-500'
                    }`}
                  >
                    {c.pt.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </section>
  );
};
