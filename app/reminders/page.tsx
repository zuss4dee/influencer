'use client';

import { useEffect, useState } from 'react';
import BottomNav from '@/app/components/BottomNav';

interface ReminderPrefs {
  dailyReminder: boolean;
  dailyTime: string;
  incompleteReminder: boolean;
  verificationAlert: boolean;
}

const STORAGE_KEY = 'reminders_prefs';

const defaultPrefs: ReminderPrefs = {
  dailyReminder: true,
  dailyTime: '09:00',
  incompleteReminder: true,
  verificationAlert: false,
};

function Toggle({
  checked,
  onChange,
  id,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  id: string;
}) {
  return (
    <label className="relative inline-flex items-center cursor-pointer shrink-0" htmlFor={id} aria-label="Toggle">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only peer"
      />
      <div className="w-11 h-6 bg-surface-dim peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
    </label>
  );
}

export default function RemindersPage() {
  const [prefs, setPrefs] = useState<ReminderPrefs>(defaultPrefs);
  const [saved, setSaved] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) setPrefs(JSON.parse(stored));
    } catch {}
  }, []);

  const update = (patch: Partial<ReminderPrefs>) => {
    setSaved(false);
    setPrefs((p) => ({ ...p, ...patch }));
  };

  const save = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {}
  };

  return (
    <div className="screen pb-24">
      {/* ─── Top App Bar ─────────────────────────────────── */}
      <header className="flex justify-between items-center w-full px-margin-page h-16 max-w-[480px] mx-auto bg-background sticky top-0 z-40">
        <button aria-label="Home" className="text-primary hover:opacity-80 transition-opacity flex items-center justify-center p-2 -ml-2 rounded-full">
          <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 0" }}>spa</span>
        </button>
        <h1 className="font-headline-lg text-headline-lg font-semibold text-primary">Babes</h1>
        <div className="w-10 h-10"></div> {/* Placeholder for balance */}
      </header>

      {/* ─── Main Content ────────────────────────────────── */}
      <main className="px-margin-page pt-stack-md pb-stack-lg flex flex-col gap-stack-lg max-w-[480px] mx-auto animate-fade-up">
        <header className="pt-stack-md">
          <h2 className="font-headline-lg text-headline-lg text-on-surface mb-2">Reminders</h2>
          <p className="font-body-md text-body-md text-on-surface-variant">Manage your notification preferences and schedules.</p>
        </header>

        <section className="flex flex-col gap-stack-md">
          {/* Card 1: Daily Reminder */}
          <div className="bg-surface rounded-xl p-stack-md border border-outline-variant soft-shadow flex items-center justify-between gap-stack-md">
            <div className="flex items-start gap-stack-md flex-1">
              <div className="w-10 h-10 rounded-full bg-primary-container/20 flex items-center justify-center shrink-0 mt-1">
                <span className="material-symbols-outlined text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>schedule</span>
              </div>
              <div className="flex flex-col gap-stack-sm">
                <h3 className="font-headline-sm text-headline-sm text-on-surface">Daily reminder</h3>
                <div className="flex items-center gap-2">
                  <span className="font-body-md text-body-md text-on-surface-variant">Time selector</span>
                  <input
                    type="time"
                    value={prefs.dailyTime}
                    disabled={!prefs.dailyReminder}
                    onChange={(e) => update({ dailyTime: e.target.value })}
                    className="inline-flex items-center px-2 py-1 rounded bg-surface-container-high border border-outline-variant/30 font-label-md text-label-md text-on-surface-variant focus:outline-none focus:border-primary disabled:opacity-50 cursor-pointer w-20 text-center shadow-inner font-semibold"
                  />
                </div>
              </div>
            </div>
            <Toggle
              id="daily-reminder"
              checked={prefs.dailyReminder}
              onChange={(v) => update({ dailyReminder: v })}
            />
          </div>

          {/* Card 2: Incomplete Tasks */}
          <div className="bg-surface rounded-xl p-stack-md border border-outline-variant soft-shadow flex items-center justify-between gap-stack-md">
            <div className="flex items-start gap-stack-md flex-1">
              <div className="w-10 h-10 rounded-full bg-secondary-container/30 flex items-center justify-center shrink-0 mt-1">
                <span className="material-symbols-outlined text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>error</span>
              </div>
              <div className="flex flex-col gap-stack-sm">
                <h3 className="font-headline-sm text-headline-sm text-on-surface">Incomplete task warnings</h3>
                <div className="flex items-center gap-2">
                  <span className="font-body-md text-body-md text-on-surface-variant">Evening alert</span>
                  <span className="inline-flex items-center px-2 py-1 rounded bg-surface-container-high font-label-md text-label-md text-on-surface-variant font-semibold">
                    19:00
                  </span>
                </div>
              </div>
            </div>
            <Toggle
              id="incomplete-reminder"
              checked={prefs.incompleteReminder}
              onChange={(v) => update({ incompleteReminder: v })}
            />
          </div>

          {/* Card 3: Verification Alerts */}
          <div className="bg-surface rounded-xl p-stack-md border border-outline-variant soft-shadow flex items-center justify-between gap-stack-md">
            <div className="flex items-start gap-stack-md flex-1">
              <div className="w-10 h-10 rounded-full bg-tertiary-container/30 flex items-center justify-center shrink-0 mt-1">
                <span className="material-symbols-outlined text-tertiary" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
              </div>
              <div className="flex flex-col gap-stack-sm">
                <h3 className="font-headline-sm text-headline-sm text-on-surface">Verification alerts</h3>
                <p className="font-body-md text-body-md text-on-surface-variant">When post synced</p>
              </div>
            </div>
            <Toggle
              id="verification-alert"
              checked={prefs.verificationAlert}
              onChange={(v) => update({ verificationAlert: v })}
            />
          </div>
        </section>

        {/* Beta Notice */}
        <section className="bg-surface-container/40 p-4 rounded-xl border border-outline-variant/60 shadow-sm mt-4">
          <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
            <strong className="text-on-surface font-semibold">Beta Note:</strong> Push notifications are simulated in this version. Your preferences are saved in local storage.
          </p>
        </section>

        {/* Save button */}
        <button
          onClick={save}
          className="w-full py-4 bg-primary text-on-primary rounded-xl font-headline-sm text-headline-sm flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98] transition-all shadow-[0_4px_16px_rgba(62,104,66,0.15)] cursor-pointer mt-6"
        >
          {saved ? (
            <>
              <span className="material-symbols-outlined text-[20px]">check</span>
              Preferences Saved
            </>
          ) : (
            'Save Preferences'
          )}
        </button>
      </main>

      <BottomNav />
    </div>
  );
}
