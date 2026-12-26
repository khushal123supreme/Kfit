import React, { useMemo, useState } from 'react';
import { Scale, User, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useFitness } from '../context/FitnessContext';
import { BiologicalSex } from '../types/fitness';
import {
  calculateBMI,
  cmToFeetInches,
  displayToKg,
  feetInchesToCm,
  getBMICategory,
  kgToDisplay,
} from '../utils/metrics';

interface ProfileModalProps {
  isOpen: boolean;
  isOnboarding?: boolean;
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  isOnboarding = false,
  onClose,
}) => {
  const { state, saveProfile, updateSettings } = useFitness();
  const existing = state.profile;
  const weightUnit = state.settings.weightUnit;

  const [name, setName] = useState(() => existing?.name ?? '');
  const [age, setAge] = useState(() => (existing?.age ? String(existing.age) : ''));
  const [sex, setSex] = useState<BiologicalSex>(() => existing?.sex ?? 'male');
  const [heightUnit, setHeightUnit] = useState<'cm' | 'ft'>('cm');
  const [heightCmInput, setHeightCmInput] = useState(() =>
    existing?.heightCm ? String(existing.heightCm) : ''
  );
  const [heightFeet, setHeightFeet] = useState(() => {
    if (!existing?.heightCm) return '';
    return String(cmToFeetInches(existing.heightCm).feet);
  });
  const [heightInches, setHeightInches] = useState(() => {
    if (!existing?.heightCm) return '';
    return String(cmToFeetInches(existing.heightCm).inches);
  });
  const [weightInput, setWeightInput] = useState(() =>
    existing?.weightKg ? String(kgToDisplay(existing.weightKg, weightUnit)) : ''
  );

  const computedHeightCm = useMemo(() => {
    if (heightUnit === 'cm') {
      const val = parseFloat(heightCmInput);
      return Number.isFinite(val) ? val : 0;
    }
    const ft = parseFloat(heightFeet) || 0;
    const inch = parseFloat(heightInches) || 0;
    return feetInchesToCm(ft, inch);
  }, [heightUnit, heightCmInput, heightFeet, heightInches]);

  const computedWeightKg = useMemo(() => {
    const val = parseFloat(weightInput);
    if (!Number.isFinite(val) || val <= 0) return 0;
    return displayToKg(val, weightUnit);
  }, [weightInput, weightUnit]);

  const previewBmi = useMemo(
    () => calculateBMI(computedWeightKg, computedHeightCm),
    [computedWeightKg, computedHeightCm]
  );

  const previewCategory = previewBmi > 0 ? getBMICategory(previewBmi) : null;

  if (!isOpen) return null;

  const handleHeightUnitSwitch = (nextUnit: 'cm' | 'ft') => {
    if (nextUnit === heightUnit) return;
    if (nextUnit === 'ft' && computedHeightCm > 0) {
      const { feet, inches } = cmToFeetInches(computedHeightCm);
      setHeightFeet(String(feet));
      setHeightInches(String(inches));
    } else if (nextUnit === 'cm' && computedHeightCm > 0) {
      setHeightCmInput(String(Math.round(computedHeightCm)));
    }
    setHeightUnit(nextUnit);
  };

  const handleWeightUnitSwitch = (nextUnit: 'kg' | 'lbs') => {
    if (nextUnit === weightUnit) return;
    if (computedWeightKg > 0) {
      setWeightInput(String(kgToDisplay(computedWeightKg, nextUnit)));
    }
    updateSettings({ weightUnit: nextUnit });
  };

  const parsedAge = parseInt(age, 10);
  const isValid =
    Number.isFinite(parsedAge) &&
    parsedAge >= 10 &&
    parsedAge <= 120 &&
    computedHeightCm >= 80 &&
    computedHeightCm <= 260 &&
    computedWeightKg >= 25 &&
    computedWeightKg <= 350;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    saveProfile({
      name,
      age: parsedAge,
      heightCm: computedHeightCm,
      weightKg: computedWeightKg,
      sex,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Fitness Profile Setup"
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[92vh] w-full flex-col rounded-t-2xl border border-neutral-800 bg-[#0D0D0D] sm:max-w-md sm:rounded-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            {isOnboarding ? (
              <div className="rounded-xl border border-neutral-800 bg-black">
                <BrandLogo className="h-9 w-9" />
              </div>
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-black">
                <User className="h-5 w-5" />
              </div>
            )}
            <div>
              <h2 className="text-base font-extrabold text-white">
                {isOnboarding ? 'Create Your Profile' : 'Edit Fitness Profile'}
              </h2>
              <p className="text-xs text-neutral-400">
                Used to calculate your BMI & calories burned per workout
              </p>
            </div>
          </div>

          {!isOnboarding && (
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-800 hover:text-white"
              aria-label="Close profile modal"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Form Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Name (Optional) */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-neutral-300">
              Your Name <span className="text-neutral-500">(optional)</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Alex"
              className="w-full rounded-xl border border-neutral-700 bg-black px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 focus:border-orange-500 focus:outline-none"
            />
          </div>

          {/* Age & Sex */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-300">
                Age (years) *
              </label>
              <input
                type="number"
                inputMode="numeric"
                min="10"
                max="120"
                required
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="25"
                className="w-full rounded-xl border border-neutral-700 bg-black px-3.5 py-2.5 text-sm font-bold text-white tabular-nums placeholder-neutral-600 focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-300">
                Sex (for kcal formula)
              </label>
              <select
                value={sex}
                onChange={(e) => setSex(e.target.value as BiologicalSex)}
                className="w-full rounded-xl border border-neutral-700 bg-black px-3 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other / Neutral</option>
              </select>
            </div>
          </div>

          {/* Height */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-neutral-300">Height *</label>
              <div className="flex rounded-lg border border-neutral-800 bg-black p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => handleHeightUnitSwitch('cm')}
                  className={`rounded-md px-2 py-0.5 ${
                    heightUnit === 'cm' ? 'bg-orange-500 text-black' : 'text-neutral-400'
                  }`}
                >
                  cm
                </button>
                <button
                  type="button"
                  onClick={() => handleHeightUnitSwitch('ft')}
                  className={`rounded-md px-2 py-0.5 ${
                    heightUnit === 'ft' ? 'bg-orange-500 text-black' : 'text-neutral-400'
                  }`}
                >
                  ft / in
                </button>
              </div>
            </div>

            {heightUnit === 'cm' ? (
              <input
                type="number"
                inputMode="decimal"
                min="80"
                max="260"
                step="any"
                required
                value={heightCmInput}
                onChange={(e) => setHeightCmInput(e.target.value)}
                placeholder="175"
                className="w-full rounded-xl border border-neutral-700 bg-black px-3.5 py-2.5 text-sm font-bold text-white tabular-nums placeholder-neutral-600 focus:border-orange-500 focus:outline-none"
              />
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <div className="relative">
                  <input
                    type="number"
                    inputMode="numeric"
                    min="2"
                    max="8"
                    required
                    value={heightFeet}
                    onChange={(e) => setHeightFeet(e.target.value)}
                    placeholder="5"
                    className="w-full rounded-xl border border-neutral-700 bg-black py-2.5 pr-9 pl-3.5 text-sm font-bold text-white tabular-nums placeholder-neutral-600 focus:border-orange-500 focus:outline-none"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-neutral-400">
                    ft
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max="11"
                    value={heightInches}
                    onChange={(e) => setHeightInches(e.target.value)}
                    placeholder="9"
                    className="w-full rounded-xl border border-neutral-700 bg-black py-2.5 pr-9 pl-3.5 text-sm font-bold text-white tabular-nums placeholder-neutral-600 focus:border-orange-500 focus:outline-none"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-neutral-400">
                    in
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Weight */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-neutral-300">
                Body Weight ({weightUnit}) *
              </label>
              <div className="flex rounded-lg border border-neutral-800 bg-black p-0.5 text-[11px] font-bold">
                {(['kg', 'lbs'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => handleWeightUnitSwitch(u)}
                    className={`rounded-md px-2 py-0.5 uppercase ${
                      weightUnit === u ? 'bg-orange-500 text-black' : 'text-neutral-400'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>

            <input
              type="number"
              inputMode="decimal"
              min="25"
              max="750"
              step="any"
              required
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              placeholder={weightUnit === 'kg' ? '72' : '158'}
              className="w-full rounded-xl border border-neutral-700 bg-black px-3.5 py-2.5 text-sm font-bold text-white tabular-nums placeholder-neutral-600 focus:border-orange-500 focus:outline-none"
            />
          </div>

          {/* Live BMI Preview */}
          {previewCategory && (
            <div className="flex items-center justify-between rounded-xl border border-neutral-800 bg-black px-4 py-3">
              <div className="flex items-center gap-2 text-xs text-neutral-300">
                <Scale className="h-4 w-4 text-orange-400" />
                <span>Estimated BMI</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="tabular-nums text-base font-extrabold text-white">
                  {previewBmi.toFixed(1)}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    previewCategory.zone === 'underweight'
                      ? 'bg-yellow-400/20 text-yellow-300'
                      : previewCategory.zone === 'normal'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {previewCategory.label}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t border-neutral-800 px-5 py-3.5">
          {isOnboarding ? (
            <button
              type="button"
              onClick={onClose}
              className="text-xs font-semibold text-neutral-400 hover:text-white"
            >
              Skip for now
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-neutral-300 hover:bg-neutral-800"
            >
              Cancel
            </button>
          )}

          <button
            type="submit"
            disabled={!isValid}
            className="rounded-xl bg-orange-500 px-5 py-2.5 text-xs font-extrabold text-black transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Save Profile
          </button>
        </div>
      </form>
    </div>
  );
};
