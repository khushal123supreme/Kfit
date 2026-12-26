import React, { useMemo, useState } from 'react';
import { Dumbbell, Plus, Search, X } from 'lucide-react';
import { useFitness } from '../context/FitnessContext';
import { EquipmentType, ExerciseDefinition, MuscleGroup } from '../types/fitness';
import { ExerciseAnimation } from './ExerciseAnimation';
import { ExerciseFormModal } from './ExerciseFormModal';

const MUSCLE_GROUPS: Array<'All' | MuscleGroup> = [
  'All',
  'Chest',
  'Back',
  'Legs',
  'Shoulders',
  'Arms',
  'Core',
  'Cardio',
];

const EQUIPMENT_TYPES: EquipmentType[] = [
  'Barbell',
  'Dumbbell',
  'Machine',
  'Cable',
  'Bodyweight',
  'Kettlebell',
  'Cardio',
];

interface ExercisePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (exercise: ExerciseDefinition) => void;
  alreadyAddedIds?: string[];
}

export const ExercisePickerModal: React.FC<ExercisePickerModalProps> = ({
  isOpen,
  onClose,
  onSelect,
  alreadyAddedIds = [],
}) => {
  const { state, createCustomExercise } = useFitness();
  const [query, setQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<'All' | MuscleGroup>('All');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customMuscle, setCustomMuscle] = useState<MuscleGroup>('Chest');
  const [customEquipment, setCustomEquipment] = useState<EquipmentType>('Barbell');
  const [formGuideExercise, setFormGuideExercise] = useState<ExerciseDefinition | null>(null);

  const filteredExercises = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.exercises.filter((ex) => {
      const matchesMuscle = selectedMuscle === 'All' || ex.muscleGroup === selectedMuscle;
      const matchesQuery =
        !q ||
        ex.name.toLowerCase().includes(q) ||
        ex.muscleGroup.toLowerCase().includes(q) ||
        ex.equipment.toLowerCase().includes(q);
      return matchesMuscle && matchesQuery;
    });
  }, [state.exercises, query, selectedMuscle]);

  if (!isOpen) return null;

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    const created = createCustomExercise(customName, customMuscle, customEquipment);
    setCustomName('');
    setShowCreateForm(false);
    onSelect(created);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Select Exercise"
    >
      <div className="flex max-h-[88vh] w-full flex-col rounded-t-2xl border border-neutral-800 bg-[#0D0D0D] sm:max-w-lg sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-800 px-4 py-3.5">
          <div className="flex items-center gap-2">
            <Dumbbell className="h-5 w-5 text-orange-400" />
            <h2 className="text-base font-bold text-white">Add Exercise</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-neutral-800 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search + Create toggle */}
        <div className="space-y-3 border-b border-neutral-800 p-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search exercises (e.g. Squat, Bench)..."
                className="w-full rounded-xl border border-neutral-700 bg-black py-2.5 pr-3 pl-9 text-sm text-white placeholder-neutral-500 focus:border-orange-500 focus:outline-none"
                autoFocus
              />
            </div>
            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                showCreateForm
                  ? 'border-orange-500 bg-orange-500/15 text-orange-400'
                  : 'border-neutral-700 bg-[#1A1A1A] text-white hover:border-neutral-500'
              }`}
            >
              <Plus className="h-4 w-4" />
              <span>Custom</span>
            </button>
          </div>

          {showCreateForm && (
            <form
              onSubmit={handleCreateCustom}
              className="space-y-2.5 rounded-xl border border-orange-500/40 bg-black p-3"
            >
              <div className="text-xs font-semibold tracking-wide text-orange-400 uppercase">
                New Custom Exercise
              </div>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Exercise name (e.g. Landmine Press)"
                className="w-full rounded-lg border border-neutral-700 bg-[#0D0D0D] px-3 py-2 text-sm text-white placeholder-neutral-500 focus:border-orange-500 focus:outline-none"
                required
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={customMuscle}
                  onChange={(e) => setCustomMuscle(e.target.value as MuscleGroup)}
                  className="rounded-lg border border-neutral-700 bg-[#0D0D0D] px-2.5 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
                >
                  {MUSCLE_GROUPS.filter((m) => m !== 'All').map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <select
                  value={customEquipment}
                  onChange={(e) => setCustomEquipment(e.target.value as EquipmentType)}
                  className="rounded-lg border border-neutral-700 bg-[#0D0D0D] px-2.5 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
                >
                  {EQUIPMENT_TYPES.map((eq) => (
                    <option key={eq} value={eq}>
                      {eq}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="rounded-lg px-3 py-1.5 text-xs font-medium text-neutral-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-orange-500 px-3.5 py-1.5 text-xs font-bold text-black transition hover:bg-orange-400"
                >
                  Create & Add
                </button>
              </div>
            </form>
          )}

          {/* Muscle Filter Chips */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {MUSCLE_GROUPS.map((mg) => {
              const active = selectedMuscle === mg;
              return (
                <button
                  key={mg}
                  type="button"
                  onClick={() => setSelectedMuscle(mg)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition ${
                    active
                      ? 'bg-orange-500 text-black'
                      : 'bg-[#1A1A1A] text-neutral-300 hover:bg-neutral-800'
                  }`}
                >
                  {mg}
                </button>
              );
            })}
          </div>
        </div>

        {/* Exercise List */}
        <div className="flex-1 overflow-y-auto p-2">
          {filteredExercises.length === 0 ? (
            <div className="py-10 text-center text-sm text-neutral-400">
              No exercises match "{query}". Try creating a custom exercise!
            </div>
          ) : (
            <ul className="space-y-1">
              {filteredExercises.map((ex) => {
                const added = alreadyAddedIds.includes(ex.id);
                return (
                  <li
                    key={ex.id}
                    className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition hover:bg-[#1A1A1A]"
                  >
                    <ExerciseAnimation
                      exerciseId={ex.id}
                      muscleGroup={ex.muscleGroup}
                      exerciseName={ex.name}
                      size="sm"
                      onClick={() => setFormGuideExercise(ex)}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(ex);
                        onClose();
                      }}
                      className="flex min-w-0 flex-1 items-center justify-between py-1 text-left"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-white">
                            {ex.name}
                          </span>
                          {ex.isCustom && (
                            <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                              Custom
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-neutral-400">
                          <span>{ex.muscleGroup}</span>
                          <span className="text-neutral-600">•</span>
                          <span>{ex.equipment}</span>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                          added
                            ? 'bg-neutral-800 text-neutral-400'
                            : 'bg-orange-500/15 text-orange-400'
                        }`}
                      >
                        {added ? 'Add Again' : '+ Add'}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <ExerciseFormModal
        exercise={formGuideExercise}
        onClose={() => setFormGuideExercise(null)}
      />
    </div>
  );
};
