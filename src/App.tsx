import React, { useCallback, useState } from 'react';
import {
  BarChart3,
  Calendar,
  Dumbbell,
  LayoutList,
  Settings,
  User,
  Users,
} from 'lucide-react';
import { BrandLogo } from './components/BrandLogo';
import { FitnessProvider, useFitness } from './context/FitnessContext';
import { SocialProvider, useSocial } from './context/SocialContext';
import { AppTab } from './types/fitness';
import { Dashboard } from './components/Dashboard';
import { WorkoutLogger } from './components/WorkoutLogger';
import { RoutineBuilder } from './components/RoutineBuilder';
import { WorkoutHistory } from './components/WorkoutHistory';
import { SocialHub } from './components/SocialHub';
import { RestTimer } from './components/RestTimer';
import { SettingsModal } from './components/SettingsModal';
import { ProfileModal } from './components/ProfileModal';
import { TutorialOverlay } from './components/TutorialOverlay';
import { SplashIntro } from './components/SplashIntro';

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'workout', label: 'Workout', icon: Dumbbell },
  { id: 'routines', label: 'Routines', icon: LayoutList },
  { id: 'history', label: 'Logs', icon: Calendar },
  { id: 'social', label: 'Social', icon: Users },
];

const AppShell: React.FC = () => {
  const { state, activeTab, setActiveTab, setTutorialCompleted, updateSettings } = useFitness();
  const { pendingPosts } = useSocial();
  const [showSplash, setShowSplash] = useState(true);
  const handleSplashFinish = useCallback(() => setShowSplash(false), []);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [tutorialReplayOpen, setTutorialReplayOpen] = useState(false);
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);

  const showTutorial = !showSplash && (!state.tutorialCompleted || tutorialReplayOpen);
  const showOnboarding =
    !showSplash &&
    state.tutorialCompleted &&
    !showTutorial &&
    !state.profile &&
    !onboardingDismissed;

  const hasActiveWorkout = Boolean(state.activeWorkout);
  const unit = state.settings.weightUnit;

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-neutral-800 bg-[#0A0A0A] p-4 md:flex">
        <div className="flex items-center gap-2.5 px-2 py-1">
          <div className="rounded-xl border border-neutral-800 bg-black">
            <BrandLogo className="h-9 w-9" />
          </div>
          <div>
            <div className="text-base font-extrabold tracking-tight text-white">KFit</div>
            <div className="text-[11px] font-medium text-neutral-400">Strength & Streaks</div>
          </div>
        </div>

        <nav className="mt-6 flex-1 space-y-1" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-tour={`nav-${item.id}`}
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-orange-500 text-black'
                    : 'text-neutral-400 hover:bg-[#171717] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`h-4.5 w-4.5 ${active ? 'text-black' : ''}`} />
                  <span>{item.label}</span>
                </span>
                {item.id === 'workout' && hasActiveWorkout && (
                  <span
                    className={`h-2 w-2 rounded-full ${active ? 'bg-black' : 'bg-orange-500'}`}
                  />
                )}
                {item.id === 'social' && pendingPosts.length > 0 && (
                  <span
                    className={`h-2 w-2 rounded-full ${active ? 'bg-black' : 'bg-orange-500'}`}
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-neutral-800 pt-3">
          <button
            type="button"
            onClick={() =>
              updateSettings({ weightUnit: unit === 'kg' ? 'lbs' : 'kg' })
            }
            className="flex w-full items-center justify-between rounded-xl border border-neutral-800 bg-[#121212] px-3 py-2 text-xs font-semibold text-neutral-200 hover:border-neutral-700"
          >
            <span>Unit</span>
            <span className="rounded bg-orange-500/15 px-2 py-0.5 font-bold text-orange-400 uppercase">
              {unit}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-neutral-300 hover:bg-[#171717] hover:text-white"
          >
            <span className="flex items-center gap-2.5">
              <User className="h-4 w-4 text-orange-400" />
              <span>{state.profile?.name || 'My Profile'}</span>
            </span>
            {!state.profile && (
              <span className="rounded bg-orange-500/20 px-1.5 py-0.5 text-[10px] font-bold text-orange-400">
                Setup
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-neutral-400 hover:bg-[#171717] hover:text-white"
          >
            <Settings className="h-4 w-4" />
            <span>Settings & Backup</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="pt-safe sticky top-0 z-20 flex items-center justify-between border-b border-neutral-800 bg-black/95 px-4 py-3 md:hidden">
        <div className="flex items-center gap-2">
          <div className="rounded-lg border border-neutral-800 bg-black">
            <BrandLogo className="h-8 w-8" />
          </div>
          <span className="text-base font-extrabold tracking-tight text-white">KFit</span>
          {hasActiveWorkout && activeTab !== 'workout' && (
            <button
              type="button"
              onClick={() => setActiveTab('workout')}
              className="ml-1 inline-flex items-center gap-1 rounded-full bg-orange-500/15 px-2.5 py-0.5 text-[11px] font-bold text-orange-400"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
              Active
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-800 bg-[#121212] text-orange-400"
            aria-label="Open profile"
            title="Profile & BMI"
          >
            <User className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              updateSettings({ weightUnit: unit === 'kg' ? 'lbs' : 'kg' })
            }
            className="rounded-lg border border-neutral-800 bg-[#121212] px-2.5 py-1.5 text-xs font-bold text-orange-400 uppercase"
          >
            {unit}
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-800 bg-[#121212] text-white"
            aria-label="Open settings"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-3 pt-4 pb-24 sm:px-6 md:pl-64 md:pr-6 md:pt-6 md:pb-12">
        <div className="md:pl-4">
          {activeTab === 'dashboard' && (
            <Dashboard onEditProfile={() => setProfileOpen(true)} />
          )}
          {activeTab === 'workout' && <WorkoutLogger />}
          {activeTab === 'routines' && <RoutineBuilder />}
          {activeTab === 'history' && <WorkoutHistory />}
          {activeTab === 'social' && <SocialHub />}
        </div>
      </main>

      {/* Floating Rest Timer Bar */}
      <RestTimer />

      {/* Mobile Bottom Tab Navigation */}
      <nav
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-neutral-800 bg-[#0A0A0A] md:hidden"
        aria-label="Mobile Navigation"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-tour={`nav-${item.id}`}
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition ${
                  active ? 'text-orange-400' : 'text-neutral-400'
                }`}
              >
                <div className="relative">
                  <Icon className="h-5 w-5" />
                  {item.id === 'workout' && hasActiveWorkout && (
                    <span className="absolute -top-0.5 -right-1 h-2 w-2 rounded-full bg-orange-500" />
                  )}
                  {item.id === 'social' && pendingPosts.length > 0 && (
                    <span className="absolute -top-0.5 -right-1 h-2 w-2 rounded-full bg-orange-500" />
                  )}
                </div>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onEditProfile={() => {
          setSettingsOpen(false);
          setProfileOpen(true);
        }}
        onReplayTutorial={() => {
          setSettingsOpen(false);
          setTutorialReplayOpen(true);
        }}
      />

      {showTutorial && (
        <TutorialOverlay
          key={tutorialReplayOpen ? 'replay-tutorial' : 'first-tutorial'}
          isOpen
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          onComplete={() => {
            if (!state.tutorialCompleted) {
              setTutorialCompleted(true);
            }
            setTutorialReplayOpen(false);
          }}
        />
      )}

      {(profileOpen || showOnboarding) && (
        <ProfileModal
          key={state.profile?.updatedAt ?? 'new-profile'}
          isOpen
          isOnboarding={showOnboarding && !profileOpen}
          onClose={() => {
            if (profileOpen) setProfileOpen(false);
            if (showOnboarding) setOnboardingDismissed(true);
          }}
        />
      )}

      {showSplash && <SplashIntro onFinish={handleSplashFinish} />}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <FitnessProvider>
      <SocialProvider>
        <AppShell />
      </SocialProvider>
    </FitnessProvider>
  );
};

export default App;
