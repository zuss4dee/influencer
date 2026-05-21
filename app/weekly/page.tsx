'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import BottomNav from '@/app/components/BottomNav';

interface Task {
  id: string;
  task_date: string;
  title: string;
  format: 'VIDEO' | 'IMAGE' | 'CAROUSEL';
  status: 'PENDING' | 'COMPLETED_MANUAL' | 'COMPLETED_AUTO' | 'FAILED';
}

const FORMAT_CONFIG = {
  VIDEO: { label: 'Reel / Video', icon: 'movie' },
  IMAGE: { label: 'Single Photo', icon: 'photo' },
  CAROUSEL: { label: 'Carousel Post', icon: 'view_carousel' },
};

const STATUS_CONFIG = {
  PENDING: {
    label: 'Pending',
    class: 'bg-surface-variant text-on-surface-variant border border-outline-variant/30 font-semibold',
  },
  COMPLETED_MANUAL: {
    label: 'Verified',
    class: 'bg-primary-fixed text-on-primary-fixed-variant border border-primary-fixed-dim/50 shadow-sm font-bold',
  },
  COMPLETED_AUTO: {
    label: 'Verified',
    class: 'bg-primary-fixed text-on-primary-fixed-variant border border-primary-fixed-dim/50 shadow-sm font-bold',
  },
  FAILED: {
    label: 'Missed',
    class: 'bg-error-container/40 text-error border border-error-container/60 shadow-sm font-bold',
  },
};

export default function WeeklyPage() {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [localToday, setLocalToday] = useState('');
  const [completed, setCompleted] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/dashboard/data')
      .then(async (res) => {
        if (res.status === 404) {
          router.push('/welcome');
          return;
        }
        const data = await res.json();
        setTasks(data.tasks || []);
        setLocalToday(data.localToday || '');
        setCompleted(data.tasks?.filter((t: Task) => t.status.startsWith('COMPLETED')).length ?? 0);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="screen flex items-center justify-center">
        <div className="spinner" />
      </div>
    );
  }

  const pct = tasks.length > 0 ? Math.round((completed / tasks.length) * 100) : 0;

  return (
    <div className="screen pb-24">
      {/* ─── Top App Bar ─────────────────────────────────── */}
      <header className="flex justify-between items-center w-full px-margin-page h-16 max-w-[480px] mx-auto bg-background sticky top-0 z-40">
        <div className="flex items-center gap-2 text-primary">
          <span className="material-symbols-outlined text-primary font-headline-lg">spa</span>
          <h1 className="font-headline-lg text-headline-lg font-semibold text-primary tracking-tight">Babes</h1>
        </div>
        <button aria-label="Profile" className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-surface-variant transition-colors">
          <div className="w-8 h-8 rounded-full bg-surface-variant border border-outline-variant overflow-hidden flex items-center justify-center">
            <span className="material-symbols-outlined text-primary text-[20px]">spa</span>
          </div>
        </button>
      </header>

      {/* ─── Main Content ────────────────────────────────── */}
      <main className="px-margin-page py-stack-md flex flex-col gap-stack-lg animate-fade-up max-w-[480px] mx-auto">
        {/* Header & Progress Section */}
        <section className="flex flex-col gap-stack-sm">
          <h2 className="font-headline-lg text-headline-lg text-on-surface">7-Day Plan</h2>
          <div className="flex justify-between items-end">
            <p className="font-body-md text-body-md text-outline">{completed} of {tasks.length} tasks completed</p>
            <span className="font-label-md text-label-md text-primary font-semibold">{pct}%</span>
          </div>
          {/* Progress Bar */}
          <div className="w-full h-[6px] bg-surface-variant rounded-full mt-2 overflow-hidden border border-outline-variant/30">
            <div className="h-full bg-primary rounded-full transition-all duration-700 ease-out" style={{ width: `${pct}%` }}></div>
          </div>
        </section>

        {/* Weekly Grid List */}
        {tasks.length === 0 ? (
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/60 p-8 text-center soft-shadow flex flex-col items-center justify-center">
            <span className="material-symbols-outlined text-outline text-4xl mb-3">calendar_month</span>
            <p className="font-body-md text-body-md text-outline">No playbook generated yet.</p>
            <Link
              href="/onboarding"
              className="font-label-md text-label-md text-primary font-semibold mt-3 flex items-center gap-1 hover:text-secondary"
            >
              Start Onboarding <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
            </Link>
          </div>
        ) : (
          <section className="bg-surface rounded-xl shadow-[0_4px_16px_rgba(0,0,0,0.03)] border border-outline-variant overflow-hidden">
            <div className="flex flex-col">
              {tasks.map((task, index) => {
                const isToday = task.task_date === localToday;
                const isPast = task.task_date < localToday;
                const format = FORMAT_CONFIG[task.format] || { label: task.format, icon: 'article' };
                const status = STATUS_CONFIG[task.status];

                return (
                  <Link key={task.id} href={`/home/task/${task.id}`} className="block">
                    <div
                      className={`flex items-center py-stack-md px-gutter border-b border-outline-variant last:border-b-0 transition-colors cursor-pointer ${
                        isToday ? 'bg-primary-container/10' : 'hover:bg-surface-container-low'
                      }`}
                    >
                      {/* Day circular number indicator */}
                      <div className="w-10 flex-shrink-0 flex justify-center items-center">
                        {isToday ? (
                          <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center shadow-sm">
                            <span className="font-label-md text-label-md text-on-primary font-bold">
                              {index + 1}
                            </span>
                          </div>
                        ) : (
                          <span className="font-label-md text-label-md text-outline font-semibold">
                            {index + 1}
                          </span>
                        )}
                      </div>

                      {/* Content details */}
                      <div className="flex-grow flex flex-col justify-center ml-2 min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`material-symbols-outlined text-[18px] shrink-0 ${
                              isToday ? 'text-primary' : 'text-outline'
                            }`}
                          >
                            {format.icon}
                          </span>
                          <span
                            className={`font-body-md text-body-md truncate ${
                              isToday
                                ? 'font-semibold text-on-surface'
                                : isPast && task.status === 'FAILED'
                                ? 'font-medium text-on-surface-variant/70 line-through'
                                : 'font-medium text-on-surface'
                            }`}
                          >
                            {task.title}
                          </span>
                        </div>
                        {isToday && (
                          <span className="font-label-sm text-label-sm text-primary mt-0.5 font-bold uppercase tracking-wider">
                            Today's Focus
                          </span>
                        )}
                      </div>

                      {/* Status Badges */}
                      <div className="flex-shrink-0 ml-4">
                        <span
                          className={`px-2.5 py-1 rounded uppercase tracking-wider font-label-sm text-label-sm border border-primary-fixed-dim/50 shadow-sm ${status.class}`}
                        >
                          {status.label}
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
