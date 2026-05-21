'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import BottomNav from '@/app/components/BottomNav';

interface Profile {
  id: string;
  niche: string;
  timezone: string;
  current_streak: number;
  max_streak: number;
  instagram_username: string | null;
}

interface Task {
  id: string;
  task_date: string;
  title: string;
  instructions: string;
  format: 'VIDEO' | 'IMAGE' | 'CAROUSEL';
  status: 'PENDING' | 'COMPLETED_MANUAL' | 'COMPLETED_AUTO' | 'FAILED';
}

interface DashboardData {
  profile: Profile;
  isConnected: boolean;
  instagramUsername: string | null;
  todayTask: Task | null;
  upcomingTasks: Task[];
  localToday: string;
  tasks: Task[];
}

const FORMAT_CONFIG = {
  VIDEO: {
    label: 'Reel / Video',
    icon: 'movie',
    bgClass: 'bg-tertiary-container text-on-tertiary-container',
  },
  IMAGE: {
    label: 'Single Photo',
    icon: 'photo',
    bgClass: 'bg-secondary-container text-on-secondary-container',
  },
  CAROUSEL: {
    label: 'Carousel Post',
    icon: 'view_carousel',
    bgClass: 'bg-primary-container text-on-primary-container',
  },
};

const STATUS_CONFIG = {
  PENDING: { label: 'Pending', color: 'bg-outline/60' },
  COMPLETED_MANUAL: { label: 'Done', color: 'bg-primary' },
  COMPLETED_AUTO: { label: 'Verified', color: 'bg-primary' },
  FAILED: { label: 'Missed', color: 'bg-error' },
};

function getUpcomingDateParts(dateStr: string) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  const weekday = d.toLocaleDateString('en-IE', { weekday: 'short' }).toUpperCase();
  return { weekday, dayNum: day };
}

export default function HomePage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const res = await fetch('/api/dashboard/data');
      if (res.status === 404) {
        router.push('/welcome');
        return;
      }
      if (!res.ok) throw new Error('Failed to load dashboard.');
      const json = await res.json();
      setData(json);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSync = async () => {
    setSyncing(true);
    setError('');
    try {
      const res = await fetch('/api/cron/verify-posts?force=true', { method: 'POST' });
      if (!res.ok) throw new Error('Sync failed. Please try again.');
      await load();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSyncing(false);
    }
  };

  if (loading) {
    return (
      <div className="screen flex items-center justify-center">
        <div className="relative w-20 h-20 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border border-primary-container animate-loader-ring" />
          <div className="absolute inset-2.5 rounded-full bg-surface-container flex items-center justify-center">
            <span className="material-symbols-outlined text-primary text-2xl animate-pulse">spa</span>
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="screen flex items-center justify-center p-6 text-center">
        <p className="font-body-md text-on-surface-variant">{error || 'Unable to load your data.'}</p>
      </div>
    );
  }

  const { profile, isConnected, instagramUsername, todayTask, upcomingTasks } = data;
  const formatTodayDisplayDate = () => {
    const d = new Date();
    return d.toLocaleDateString('en-IE', { weekday: 'long', day: 'numeric', month: 'short' });
  };

  return (
    <div className="screen pb-24">
      {/* ─── Top App Bar ─────────────────────────────────── */}
      <header className="bg-background flex justify-between items-center w-full px-margin-page h-16 max-w-[480px] mx-auto sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-primary font-headline-lg">spa</span>
          <span className="font-headline-md text-headline-md font-semibold text-primary">Babes</span>
        </div>
        <div className="flex items-center gap-2 bg-surface-container-low px-3 py-1.5 rounded-full border border-outline-variant">
          <div className="w-5 h-5 rounded-full overflow-hidden bg-surface-dim flex items-center justify-center">
            {isConnected ? (
              <img
                alt="Profile"
                className="w-full h-full object-cover"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuBLGbsELydYIwtVFIMcAVA4A5M2p43QsgPPGXgdvxqsPlBK1l1Tf_JXg4u6ABKDgfJkdxljrvnzlaW-V5CA8xphFhs3vIR2YwgawkKNasv7JQl0ilGIfWKysMb2DoJLWlh3E6JxkeDhy1cpCZZ0g6_HYk5AjPzV16sUXkAKoZ6d9iz-_TSN9qqmRSrg2JyQ-9UV2nYakuG1yLf8qu9JXrR9OCDwV4EEeOPD_V589H-Zc1G2sskDPdvOSgVHWw9PBqnS40cxNBYBx40"
              />
            ) : (
              <span className="material-symbols-outlined text-[14px] text-outline">account_circle</span>
            )}
          </div>
          <span className="font-label-md text-label-md text-on-surface-variant">
            {isConnected ? `@${instagramUsername || 'connected'}` : 'Not Linked'}
          </span>
        </div>
      </header>

      {/* ─── Main Content ────────────────────────────────── */}
      <main className="flex-1 w-full max-w-[480px] mx-auto px-margin-page py-stack-md flex flex-col gap-stack-lg animate-fade-up">
        {/* Error Alert */}
        {error && (
          <div className="bg-error-container/30 border border-error/20 text-error p-3 rounded-lg font-body-md text-body-md">
            {error}
          </div>
        )}

        {/* Streak Card */}
        <section className="bg-primary text-on-primary rounded-xl p-6 relative overflow-hidden flex flex-col gap-2">
          {/* Subtle background pattern/gradient */}
          <div className="absolute inset-0 opacity-10 bg-gradient-to-tr from-black/0 via-white/20 to-white/0"></div>
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
          <div className="flex items-center gap-2 z-10">
            <span className="material-symbols-outlined font-headline-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
              local_fire_department
            </span>
            <span className="font-label-md text-label-md uppercase tracking-wider text-primary-fixed">
              Current Streak
            </span>
          </div>
          <h2 className="font-headline-lg text-headline-lg z-10">
            {profile.current_streak} {profile.current_streak === 1 ? 'Day' : 'Day'} Consistency Streak
          </h2>
          <p className="font-body-md text-body-md text-primary-fixed-dim z-10 mt-1">
            {profile.current_streak > 0
              ? "Keep it up! You're building great momentum."
              : 'Start your playbook streak today by executing your first task.'}
          </p>
        </section>

        {/* Instagram Connect Banner (Only if not connected) */}
        {!isConnected && (
          <div className="bg-secondary-container/40 border border-secondary/20 rounded-xl p-4 flex items-center justify-between gap-4 shadow-sm">
            <div>
              <p className="font-headline-sm text-headline-sm text-secondary font-semibold">
                Link Instagram
              </p>
              <p className="font-body-md text-body-md text-on-surface-variant mt-1">
                Verify consistency streaks automatically when you sync.
              </p>
            </div>
            <Link
              href="/api/auth/instagram"
              className="bg-secondary text-on-secondary font-label-md text-label-md px-3.5 py-2 rounded-lg border border-secondary/50 shadow-sm shrink-0 whitespace-nowrap hover:opacity-95 transition-opacity"
            >
              Connect →
            </Link>
          </div>
        )}

        {/* Today's Focus Card (Bento centerpiece) */}
        <section className="flex flex-col gap-stack-md">
          <div className="flex items-end justify-between">
            <h3 className="font-headline-sm text-headline-sm text-on-background">Today's Focus</h3>
            <div className="flex items-center gap-2">
              <span className="font-label-md text-label-md text-outline">{formatTodayDisplayDate()}</span>
              {isConnected && (
                <button
                  onClick={handleSync}
                  disabled={syncing}
                  className="font-label-md text-label-md text-primary hover:text-secondary flex items-center gap-1 transition-colors cursor-pointer"
                >
                  {syncing ? (
                    <span className="spinner w-[12px] h-[12px]" />
                  ) : (
                    <span className="material-symbols-outlined text-[14px]">sync</span>
                  )}
                  {syncing ? 'Syncing...' : 'Sync'}
                </button>
              )}
            </div>
          </div>

          {todayTask ? (
            <Link href={`/home/task/${todayTask.id}`} className="block group">
              <div className="bg-surface-container-lowest rounded-xl border border-outline-variant soft-shadow p-5 relative cursor-pointer hover:border-primary-container transition-colors group">
                {/* Status Badge */}
                <div className="absolute top-5 right-5 bg-surface-container-low border border-outline-variant rounded px-2 py-1 flex items-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${STATUS_CONFIG[todayTask.status].color}`} />
                  <span className="font-label-sm text-label-sm text-on-surface-variant uppercase">
                    {STATUS_CONFIG[todayTask.status].label}
                  </span>
                </div>

                {/* Format Indicator */}
                <div className="flex items-center gap-2 mb-4">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      FORMAT_CONFIG[todayTask.format].bgClass
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                      {FORMAT_CONFIG[todayTask.format].icon}
                    </span>
                  </div>
                  <span className="font-label-md text-label-md text-on-surface-variant">
                    {FORMAT_CONFIG[todayTask.format].label}
                  </span>
                </div>

                {/* Title & Instructions */}
                <h4 className="font-headline-md text-headline-md text-on-background mb-2 pr-16 group-hover:text-primary transition-colors">
                  {todayTask.title}
                </h4>
                <p className="font-body-md text-body-md text-outline mb-6">
                  {todayTask.instructions}
                </p>

                {/* Tap Prompt Footer */}
                <div className="flex items-center justify-between border-t border-surface-container pt-4 mt-auto">
                  <span className="font-label-md text-label-md text-on-surface-variant flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]">touch_app</span>
                    Tap card to view instructions
                  </span>
                  <span className="material-symbols-outlined text-outline group-hover:text-primary transition-colors">
                    arrow_forward
                  </span>
                </div>
              </div>
            </Link>
          ) : (
            <div className="bg-surface-container-lowest rounded-xl border border-outline-variant border-dashed p-8 text-center soft-shadow flex flex-col items-center justify-center">
              <span className="material-symbols-outlined text-outline text-4xl mb-3">explore</span>
              <p className="font-body-md text-body-md text-outline">No content planned for today.</p>
              <Link
                href="/onboarding"
                className="font-label-md text-label-md text-primary font-semibold mt-3 flex items-center gap-1 hover:text-secondary"
              >
                Regenerate 7-Day Plan <span className="material-symbols-outlined text-[14px]">refresh</span>
              </Link>
            </div>
          )}
        </section>

        {/* Coming Up Next */}
        {upcomingTasks.length > 0 && (
          <section className="flex flex-col gap-stack-md">
            <div className="flex justify-between items-end">
              <h3 className="font-headline-sm text-headline-sm text-on-background">Coming Up Next</h3>
              <Link
                href="/weekly"
                className="font-label-md text-label-md text-primary font-semibold hover:text-secondary"
              >
                See Full Week →
              </Link>
            </div>
            <div className="flex flex-col gap-3">
              {upcomingTasks.slice(0, 3).map((task, idx) => {
                const { weekday, dayNum } = getUpcomingDateParts(task.task_date);
                const opacityClass = idx === 0 ? 'opacity-80' : idx === 1 ? 'opacity-60' : 'opacity-40';
                return (
                  <Link key={task.id} href={`/home/task/${task.id}`} className="block">
                    <div className={`bg-surface-container-lowest rounded-xl border border-outline-variant p-4 flex items-center gap-4 ${opacityClass} hover:opacity-100 transition-opacity cursor-pointer`}>
                      <div className="flex flex-col items-center justify-center min-w-[48px] bg-surface-container-low rounded p-2">
                        <span className="font-label-sm text-label-sm text-on-surface-variant">
                          {weekday}
                        </span>
                        <span className="font-headline-sm text-headline-sm text-on-background font-semibold">
                          {dayNum}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-label-sm text-label-sm text-on-surface-variant uppercase mb-1 flex items-center gap-1">
                          <span className="material-symbols-outlined text-[12px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                            {FORMAT_CONFIG[task.format]?.icon || 'article'}
                          </span>
                          {FORMAT_CONFIG[task.format]?.label || task.format}
                        </div>
                        <div className="font-body-lg text-body-lg font-medium text-on-background truncate">
                          {task.title}
                        </div>
                      </div>
                      <span className="material-symbols-outlined text-outline">
                        {task.status !== 'PENDING' ? 'check_circle' : 'lock'}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Weekly summary strip */}
        {data.tasks.length > 0 && (() => {
          const completed = data.tasks.filter((t: Task) => t.status.startsWith('COMPLETED')).length;
          const pct = Math.round((completed / data.tasks.length) * 100);
          return (
            <section className="bg-surface-container-lowest rounded-xl border border-outline-variant p-5 shadow-sm">
              <div className="flex justify-between items-center mb-3">
                <span className="font-label-md text-label-md text-on-surface-variant font-semibold uppercase tracking-wider">
                  Weekly Plan Progress
                </span>
                <span className="font-label-md text-label-md text-primary font-bold">
                  {completed} / {data.tasks.length} ({pct}%)
                </span>
              </div>
              <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden border border-outline-variant/20 shadow-inner">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-700 ease-out"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </section>
          );
        })()}
      </main>

      <BottomNav />
    </div>
  );
}
