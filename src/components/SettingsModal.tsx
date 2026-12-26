import React, { useRef, useState } from 'react';
import {
  BookOpen,
  Download,
  RefreshCw,
  Settings,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import { useFitness } from '../context/FitnessContext';
import { formatLocalDateKey, kgToDisplay } from '../utils/metrics';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEditProfile?: () => void;
  onReplayTutorial?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  onEditProfile,
  onReplayTutorial,
}) => {
  const {
    state,
    updateSettings,
    exportBackupJson,
    importBackupJson,
    resetDemoData,
    clearAllData,
  } = useFitness();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  if (!isOpen) return null;

  const { settings } = state;

  const handleExport = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kfit-backup-${formatLocalDateKey(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage({ type: 'ok', text: 'Backup exported as JSON.' });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      importBackupJson(text);
      setStatusMessage({ type: 'ok', text: 'Backup restored successfully!' });
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to import backup.',
      });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="App Settings"
    >
      <div className="flex max-h-[88vh] w-full flex-col rounded-t-2xl border border-neutral-800 bg-[#0D0D0D] sm:max-w-lg sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-800 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-orange-400" />
            <h2 className="text-base font-extrabold text-white">Settings & Data</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-800 hover:text-white"
            aria-label="Close settings"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Fitness Profile Shortcut */}
          {onEditProfile && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold tracking-wider text-neutral-400 uppercase">
                Body Profile
              </h3>
              <button
                type="button"
                onClick={onEditProfile}
                className="flex w-full items-center justify-between rounded-xl border border-neutral-800 bg-black px-4 py-3 text-left transition hover:border-orange-500"
              >
                <div className="flex items-center gap-3">
                  <User className="h-4.5 w-4.5 text-orange-400" />
                  <div>
                    <div className="text-sm font-semibold text-white">
                      {state.profile ? 'Edit Height, Weight & Age' : 'Set Up Fitness Profile'}
                    </div>
                    <div className="text-xs text-neutral-400">
                      {state.profile
                        ? `${state.profile.heightCm} cm • ${kgToDisplay(state.profile.weightKg, settings.weightUnit)} ${settings.weightUnit} • Age ${state.profile.age}`
                        : 'Required for personalized BMI & workout calories'}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-bold text-orange-400">Edit</span>
              </button>
            </div>
          )}

          {/* Units & Streak Goal */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold tracking-wider text-neutral-400 uppercase">
              Training Preferences
            </h3>

            <div className="flex items-center justify-between rounded-xl border border-neutral-800 bg-black px-4 py-3">
              <div>
                <div className="text-sm font-semibold text-white">Weight Unit</div>
                <div className="text-xs text-neutral-400">Display & input weights in kg or lbs</div>
              </div>
              <div className="flex rounded-lg border border-neutral-700 bg-[#0D0D0D] p-0.5">
                {(['kg', 'lbs'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => updateSettings({ weightUnit: u })}
                    className={`rounded-md px-3 py-1 text-xs font-bold uppercase transition ${
                      settings.weightUnit === u
                        ? 'bg-orange-500 text-black'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-neutral-800 bg-black px-4 py-3">
              <div>
                <div className="text-sm font-semibold text-white">Weekly Streak Goal</div>
                <div className="text-xs text-neutral-400">Workouts per week to extend streak</div>
              </div>
              <select
                value={settings.weeklyGoal}
                onChange={(e) => updateSettings({ weeklyGoal: Number(e.target.value) })}
                className="rounded-lg border border-neutral-700 bg-[#0D0D0D] px-3 py-1.5 text-xs font-bold text-white tabular-nums"
              >
                {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                  <option key={n} value={n}>
                    {n} / week
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Rest Timer Preferences */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold tracking-wider text-neutral-400 uppercase">
              Rest Timer
            </h3>

            <div className="flex items-center justify-between rounded-xl border border-neutral-800 bg-black px-4 py-3">
              <div>
                <div className="text-sm font-semibold text-white">Default Rest Duration</div>
                <div className="text-xs text-neutral-400">Applied to newly added exercises</div>
              </div>
              <select
                value={settings.defaultRestSeconds}
                onChange={(e) =>
                  updateSettings({ defaultRestSeconds: Number(e.target.value) })
                }
                className="rounded-lg border border-neutral-700 bg-[#0D0D0D] px-3 py-1.5 text-xs font-bold text-white tabular-nums"
              >
                {[45, 60, 90, 120, 150, 180].map((s) => (
                  <option key={s} value={s}>
                    {s}s
                  </option>
                ))}
              </select>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-neutral-800 bg-black px-4 py-3">
              <div>
                <div className="text-sm font-semibold text-white">Auto-Start on Set Done</div>
                <div className="text-xs text-neutral-400">Start countdown when checking off a set</div>
              </div>
              <input
                type="checkbox"
                checked={settings.autoStartRestTimer}
                onChange={(e) => updateSettings({ autoStartRestTimer: e.target.checked })}
                className="h-4 w-4 accent-orange-500"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-neutral-800 bg-black px-4 py-3">
              <div>
                <div className="text-sm font-semibold text-white">Completion Sound Chime</div>
                <div className="text-xs text-neutral-400">Play audio tone when rest hits 0:00</div>
              </div>
              <input
                type="checkbox"
                checked={settings.soundEnabled}
                onChange={(e) => updateSettings({ soundEnabled: e.target.checked })}
                className="h-4 w-4 accent-orange-500"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-neutral-800 bg-black px-4 py-3">
              <div>
                <div className="text-sm font-semibold text-white">Auto-Share Finished Workouts</div>
                <div className="text-xs text-neutral-400">
                  Queues offline & posts to Social automatically when online
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.autoShareSocial}
                onChange={(e) => updateSettings({ autoShareSocial: e.target.checked })}
                className="h-4 w-4 accent-orange-500"
              />
            </label>
          </div>

          {/* Local Storage & Backup */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold tracking-wider text-neutral-400 uppercase">
              Local Storage Backup
            </h3>

            {statusMessage && (
              <div
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                  statusMessage.type === 'ok'
                    ? 'border border-orange-500/40 bg-orange-500/15 text-orange-400'
                    : 'border border-white/40 bg-white/10 text-white'
                }`}
              >
                {statusMessage.text}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleExport}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-neutral-700 bg-[#1A1A1A] py-2.5 text-xs font-bold text-white hover:border-neutral-500"
              >
                <Download className="h-4 w-4 text-orange-400" />
                <span>Export JSON</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-neutral-700 bg-[#1A1A1A] py-2.5 text-xs font-bold text-white hover:border-neutral-500"
              >
                <Upload className="h-4 w-4 text-orange-400" />
                <span>Import JSON</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setStatusMessage({ type: 'ok', text: 'Starter routines restored.' });
                }}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-neutral-800 bg-black py-2.5 text-xs font-semibold text-neutral-200 hover:border-neutral-700"
              >
                <RefreshCw className="h-3.5 w-3.5 text-orange-400" />
                <span>Reset Routines</span>
              </button>

              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-neutral-800 bg-black py-2.5 text-xs font-semibold text-orange-400 hover:border-orange-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear All Data</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    clearAllData();
                    setConfirmClear(false);
                    setStatusMessage({ type: 'ok', text: 'All workouts and routines cleared.' });
                  }}
                  className="rounded-xl bg-orange-500 py-2.5 text-xs font-bold text-black"
                >
                  Confirm Wipe
                </button>
              )}
            </div>

            {onReplayTutorial && (
              <button
                type="button"
                onClick={onReplayTutorial}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-neutral-800 bg-black py-2.5 text-xs font-semibold text-neutral-200 hover:border-orange-500 hover:text-orange-400"
              >
                <BookOpen className="h-3.5 w-3.5 text-orange-400" />
                <span>Replay App Tutorial</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
