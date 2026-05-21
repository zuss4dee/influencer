'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import BottomNav from '@/app/components/BottomNav';

interface Profile {
  niche: string;
  timezone: string;
  current_streak: number;
  max_streak: number;
  instagram_username: string | null;
}

export default function SettingsPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [instagramUsername, setInstagramUsername] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  // States for mock toggles
  const [pushEnabled, setPushEnabled] = useState(true);
  const [syncEnabled, setSyncEnabled] = useState(false);

  useEffect(() => {
    fetch('/api/dashboard/data')
      .then(async (res) => {
        if (res.status === 404) {
          router.push('/welcome');
          return;
        }
        const data = await res.json();
        setProfile(data.profile);
        setIsConnected(data.isConnected);
        setInstagramUsername(data.instagramUsername);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleReset = async () => {
    if (!confirm('This will clear all your tasks and consistency streaks. Are you sure you want to reset?')) return;
    setResetting(true);
    try {
      await fetch('/api/profiles/reset', { method: 'POST' });
      router.push('/welcome');
    } catch {
      setResetting(false);
    }
  };

  const handleRegenerate = async () => {
    if (!profile) return;
    setRegenerating(true);
    try {
      const res = await fetch('/api/profiles/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ niche: profile.niche, timezone: profile.timezone }),
      });
      if (res.ok) router.push('/home');
    } finally {
      setRegenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="screen flex items-center justify-center">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="screen pb-24">
      {/* ─── Top App Bar ─────────────────────────────────── */}
      <header className="flex justify-between items-center w-full px-margin-page h-16 max-w-[480px] mx-auto bg-background sticky top-0 z-40">
        <button className="flex items-center justify-center text-primary hover:opacity-80 transition-opacity active:scale-95 duration-150 cursor-pointer">
          <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 0" }}>spa</span>
        </button>
        <h1 className="font-headline-lg text-headline-lg font-semibold text-primary">Babes</h1>
        <div className="w-6 h-6"></div> {/* Spacer for center alignment */}
      </header>

      {/* ─── Main Content ────────────────────────────────── */}
      <main className="w-full max-w-[480px] mx-auto px-margin-page flex flex-col gap-stack-lg pt-4 animate-fade-up">
        <header>
          <h2 className="font-headline-md text-headline-md text-on-surface mb-2">Settings</h2>
          <p className="font-body-md text-body-md text-on-surface-variant">Manage your profile and sandbox controls.</p>
        </header>

        {/* Instagram Status Card */}
        <section className="bg-surface-container-lowest rounded-lg thin-border soft-blur-shadow p-stack-md flex items-center justify-between">
          <div className="flex items-center gap-gutter">
            <div className="w-10 h-10 rounded-full bg-surface-container-high flex items-center justify-center overflow-hidden border border-outline-variant/30">
              {isConnected ? (
                <img
                  alt="Profile"
                  className="w-full h-full object-cover"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuBqKRzzTMb-vomTO_2QefyPGHczCOff2Y77d5KJ39I1YygD86EA9H6zsrXW1ZrrNP_ZVY09HsT5d6kzy8Rbr-85r-cE6I7JXDnVaothaFRZ5tl9BNItkR34C3jCqybmCkiL9VbB-B_jKeHZw2f4gxuECEM3vt6Jea5vwa1S0xDzF2JO6kKJX19FoDgk-jRDZPxduqib7ZrbP3Zuw3YVbTjSDJ3uaVoAgws5JBPfkrosDQqf81ZkgU7t3fOhZ3q-2o58NmbHe-QaIcA"
                />
              ) : (
                <span className="material-symbols-outlined text-outline text-[20px]">account_circle</span>
              )}
            </div>
            <div>
              <h3 className="font-label-md text-label-md text-on-surface max-w-[180px] truncate">
                {isConnected ? `@${instagramUsername || 'connected'}` : 'Sandbox Account'}
              </h3>
              <span className={`font-label-sm text-label-sm flex items-center gap-1 mt-1 font-bold tracking-wider ${
                isConnected ? 'text-primary' : 'text-outline'
              }`}>
                <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  check_circle
                </span>
                {isConnected ? 'Connected' : 'Disconnected'}
              </span>
            </div>
          </div>
          {isConnected ? (
            <button className="px-3 py-1.5 rounded thin-border bg-transparent text-on-surface hover:bg-surface-container-low transition-colors font-label-md text-label-md">
              Active
            </button>
          ) : (
            <a
              href="/api/auth/instagram"
              className="px-3 py-1.5 rounded thin-border bg-primary text-on-primary hover:opacity-95 transition-opacity font-label-md text-label-md font-semibold text-center cursor-pointer"
            >
              Connect
            </a>
          )}
        </section>

        {/* Niche/Timezone Grid */}
        <section className="grid grid-cols-2 gap-stack-md">
          {/* Niche Card */}
          <div className="bg-surface-container-lowest rounded-lg thin-border soft-blur-shadow p-stack-md flex flex-col gap-2">
            <span className="material-symbols-outlined text-surface-tint" style={{ fontVariationSettings: "'FILL' 0" }}>local_cafe</span>
            <div>
              <p className="font-label-sm text-label-sm text-on-surface-variant uppercase">Niche</p>
              <p className="font-body-md text-body-md text-on-surface font-medium mt-1 truncate">
                {profile?.niche || 'Fashion'}
              </p>
            </div>
          </div>
          {/* Timezone Card */}
          <div className="bg-surface-container-lowest rounded-lg thin-border soft-blur-shadow p-stack-md flex flex-col gap-2">
            <span className="material-symbols-outlined text-surface-tint" style={{ fontVariationSettings: "'FILL' 0" }}>schedule</span>
            <div>
              <p className="font-label-sm text-label-sm text-on-surface-variant uppercase">Zone</p>
              <p className="font-body-md text-body-md text-on-surface font-medium mt-1 truncate">
                {profile?.timezone || 'GMT'}
              </p>
            </div>
          </div>
        </section>

        {/* Preferences List */}
        <section className="bg-surface-container-lowest rounded-lg thin-border soft-blur-shadow overflow-hidden">
          <h3 className="font-label-md text-label-md text-on-surface-variant uppercase px-4 pt-4 pb-2">Preferences</h3>
          <div className="flex flex-col">
            <div className="flex justify-between items-center px-4 py-3 border-t border-surface-variant">
              <span className="font-body-md text-body-md text-on-surface">Push Notifications</span>
              <label className="relative inline-flex items-center cursor-pointer" htmlFor="push-notifications" aria-label="Toggle Push">
                <input
                  id="push-notifications"
                  type="checkbox"
                  checked={pushEnabled}
                  onChange={(e) => setPushEnabled(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-surface-variant peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>
            <div className="flex justify-between items-center px-4 py-3 border-t border-surface-variant">
              <span className="font-body-md text-body-md text-on-surface">Data Sync</span>
              <label className="relative inline-flex items-center cursor-pointer" htmlFor="data-sync" aria-label="Toggle Sync">
                <input
                  id="data-sync"
                  type="checkbox"
                  checked={syncEnabled}
                  onChange={(e) => setSyncEnabled(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-surface-variant peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>
          </div>
        </section>

        {/* Playbook Control Section */}
        <section className="flex flex-col gap-3">
          <button
            onClick={handleRegenerate}
            disabled={regenerating}
            className="w-full py-3.5 bg-transparent text-on-surface border border-outline-variant rounded-xl hover:bg-surface-container-low active:scale-[0.98] transition-all font-headline-sm text-headline-sm flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[18px]">refresh</span>
            {regenerating ? 'Regenerating...' : 'Regenerate 7-Day Plan'}
          </button>
        </section>

        {/* Danger Zone Section */}
        <section className="bg-error-container/30 rounded-lg thin-border border-error/20 p-stack-md mt-4">
          <h3 className="font-headline-sm text-headline-sm text-error mb-2">Danger Zone</h3>
          <p className="font-body-md text-body-md text-on-surface-variant mb-4">Resetting the demo will clear all current sandbox configurations and disconnect linked accounts.</p>
          <button
            onClick={handleReset}
            disabled={resetting}
            className="w-full py-2 px-4 rounded bg-error text-on-error font-label-md text-label-md shadow-sm hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[18px]">warning</span>
            {resetting ? 'Resetting...' : 'Reset Demo'}
          </button>
        </section>

        {/* Version label */}
        <p className="font-label-sm text-label-sm text-outline text-center mt-4">
          Babes Idea · Beta v0.1.0 · Serene Agency UX
        </p>
      </main>

      <BottomNav />
    </div>
  );
}
