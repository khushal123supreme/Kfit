import React from 'react';
import { Edit3, Scale, UserPlus } from 'lucide-react';
import { useFitness } from '../context/FitnessContext';
import {
  calculateBMI,
  cmToFeetInches,
  getBMICategory,
  kgToDisplay,
} from '../utils/metrics';

interface BMIGaugeProps {
  onEditProfile: () => void;
}

const MIN_BMI = 12;
const MAX_BMI = 38;

function bmiToAngleDeg(bmi: number): number {
  const clamped = Math.max(MIN_BMI, Math.min(MAX_BMI, bmi));
  const ratio = (clamped - MIN_BMI) / (MAX_BMI - MIN_BMI);
  // 180 deg (left) -> 0 deg (right) in standard polar coordinates where 180 is left, 90 is top, 0 is right
  return 180 - ratio * 180;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy - r * Math.sin(rad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startBmi: number,
  endBmi: number
): string {
  const a1 = bmiToAngleDeg(startBmi);
  const a2 = bmiToAngleDeg(endBmi);
  const start = polarToCartesian(cx, cy, r, a1);
  const end = polarToCartesian(cx, cy, r, a2);
  const largeArc = Math.abs(a1 - a2) > 180 ? 1 : 0;
  // Sweep = 1 draws clockwise in SVG screen coords (from left 180° up over top 90° to right 0°)
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export const BMIGauge: React.FC<BMIGaugeProps> = ({ onEditProfile }) => {
  const { state } = useFitness();
  const { profile, settings } = state;
  const unit = settings.weightUnit;

  const bmi = profile ? calculateBMI(profile.weightKg, profile.heightCm) : 0;
  const category = profile ? getBMICategory(bmi) : null;

  const cx = 140;
  const cy = 132;
  const r = 98;

  const needleAngle = profile ? bmiToAngleDeg(bmi) : 135;
  const needleTip = polarToCartesian(cx, cy, r - 14, needleAngle);
  const needleLeft = polarToCartesian(cx, cy, 7, needleAngle + 90);
  const needleRight = polarToCartesian(cx, cy, 7, needleAngle - 90);

  const ticks = [15, 18.5, 25, 30, 35];

  const zoneBadgeStyle =
    category?.zone === 'underweight'
      ? 'border-yellow-400/40 bg-yellow-400/15 text-yellow-300'
      : category?.zone === 'normal'
        ? 'border-emerald-400/40 bg-emerald-400/15 text-emerald-300'
        : 'border-rose-500/40 bg-rose-500/15 text-rose-300';

  const ftIn = profile ? cmToFeetInches(profile.heightCm) : null;

  return (
    <section className="rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/15 text-orange-400">
            <Scale className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white sm:text-base">
              {profile?.name ? `${profile.name}'s Body Mass Index` : 'Body Mass Index (BMI)'}
            </h2>
            <p className="text-xs text-neutral-400">
              {profile
                ? `${profile.heightCm} cm (${ftIn?.feet}'${ftIn?.inches}") • ${kgToDisplay(profile.weightKg, unit)} ${unit} • Age ${profile.age}`
                : 'Set up your profile for BMI & personalized calorie burn'}
            </p>
          </div>
        </div>

        <button
          type="button"
          data-tour="set-profile"
          onClick={onEditProfile}
          className="flex shrink-0 items-center gap-1.5 rounded-xl border border-neutral-700 bg-[#1A1A1A] px-3 py-1.5 text-xs font-semibold text-white transition hover:border-orange-500 hover:text-orange-400"
        >
          {profile ? <Edit3 className="h-3.5 w-3.5" /> : <UserPlus className="h-3.5 w-3.5" />}
          <span>{profile ? 'Edit Profile' : 'Set Profile'}</span>
        </button>
      </div>

      {!profile ? (
        <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-neutral-800 bg-black px-4 py-7 text-center">
          <p className="text-sm text-neutral-300">
            Add your height, weight, and age to unlock your BMI speedometer and personalized workout calories.
          </p>
          <button
            type="button"
            onClick={onEditProfile}
            className="mt-3 rounded-xl bg-orange-500 px-4 py-2 text-xs font-extrabold text-black transition hover:bg-orange-400"
          >
            Create Profile
          </button>
        </div>
      ) : (
        <div className="mt-2 flex flex-col items-center">
          {/* Speedometer SVG */}
          <svg
            viewBox="0 0 280 162"
            className="w-full max-w-[300px] overflow-visible select-none"
            role="img"
            aria-label={`BMI Speedometer showing ${bmi}, category ${category?.label}`}
          >
            {/* Background track */}
            <path
              d={describeArc(cx, cy, r, MIN_BMI, MAX_BMI)}
              fill="none"
              stroke="#1A1A1A"
              strokeWidth="24"
              strokeLinecap="round"
            />

            {/* Zone 1: Yellow - Underweight (< 18.5) */}
            <path
              d={describeArc(cx, cy, r, MIN_BMI, 18.3)}
              fill="none"
              stroke="#FACC15"
              strokeWidth="18"
              strokeLinecap="butt"
              opacity={category?.zone === 'underweight' ? 1 : 0.72}
            />

            {/* Zone 2: Green - Normal (18.5 - 24.9) */}
            <path
              d={describeArc(cx, cy, r, 18.7, 24.8)}
              fill="none"
              stroke="#22C55E"
              strokeWidth="18"
              strokeLinecap="butt"
              opacity={category?.zone === 'normal' ? 1 : 0.72}
            />

            {/* Zone 3: Red - Obese (>= 25.0) */}
            <path
              d={describeArc(cx, cy, r, 25.2, MAX_BMI)}
              fill="none"
              stroke="#EF4444"
              strokeWidth="18"
              strokeLinecap="butt"
              opacity={category?.zone === 'obese' ? 1 : 0.72}
            />

            {/* Scale Ticks */}
            {ticks.map((t) => {
              const ang = bmiToAngleDeg(t);
              const inner = polarToCartesian(cx, cy, r - 15, ang);
              const outer = polarToCartesian(cx, cy, r + 11, ang);
              const labelPt = polarToCartesian(cx, cy, r + 22, ang);
              return (
                <g key={t}>
                  <line
                    x1={inner.x}
                    y1={inner.y}
                    x2={outer.x}
                    y2={outer.y}
                    stroke="#94A3B8"
                    strokeWidth="1.5"
                    strokeOpacity="0.6"
                  />
                  <text
                    x={labelPt.x}
                    y={labelPt.y + 3}
                    textAnchor="middle"
                    className="fill-neutral-400 text-[10px] font-semibold tabular-nums"
                  >
                    {t}
                  </text>
                </g>
              );
            })}

            {/* Speedometer Needle */}
            <polygon
              points={`${needleLeft.x.toFixed(1)},${needleLeft.y.toFixed(1)} ${needleTip.x.toFixed(1)},${needleTip.y.toFixed(1)} ${needleRight.x.toFixed(1)},${needleRight.y.toFixed(1)}`}
              fill="#FFFFFF"
            />
            <circle cx={cx} cy={cy} r="9" fill="#000000" stroke="#FFFFFF" strokeWidth="3" />
          </svg>

          {/* Numeric Readout & Zone Badge */}
          <div className="-mt-1 flex flex-col items-center gap-1.5">
            <div className="flex items-baseline gap-2">
              <span className="tabular-nums text-3xl font-black tracking-tight text-white">
                {bmi.toFixed(1)}
              </span>
              <span className="text-xs font-bold tracking-wider text-neutral-400 uppercase">
                BMI
              </span>
            </div>

            {category && (
              <span
                className={`rounded-full border px-3 py-0.5 text-xs font-bold ${zoneBadgeStyle}`}
              >
                {category.label} ({category.rangeText})
              </span>
            )}
          </div>

          {/* 3-Zone Legend */}
          <div className="mt-4 grid w-full grid-cols-3 gap-2 border-t border-neutral-800 pt-3 text-center text-[11px]">
            <div className="flex flex-col items-center gap-0.5">
              <span className="inline-flex items-center gap-1.5 font-semibold text-yellow-300">
                <span className="h-2 w-2 rounded-full bg-yellow-400" />
                Underweight
              </span>
              <span className="text-neutral-500 tabular-nums">&lt; 18.5</span>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Normal
              </span>
              <span className="text-neutral-500 tabular-nums">18.5 – 24.9</span>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <span className="inline-flex items-center gap-1.5 font-semibold text-rose-300">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                Obese
              </span>
              <span className="text-neutral-500 tabular-nums">≥ 25.0</span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
