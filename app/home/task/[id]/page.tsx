'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface Task {
  id: string;
  task_date: string;
  title: string;
  instructions: string;
  format: 'VIDEO' | 'IMAGE' | 'CAROUSEL';
  status: 'PENDING' | 'COMPLETED_MANUAL' | 'COMPLETED_AUTO' | 'FAILED';
  meta_media_id?: string | null;
  verified_at?: string | null;
}

// Helper to parse content hooks and numbered instructions
function parseInstructions(instructions: string): { hook: string; steps: string[] } {
  if (!instructions) return { hook: '', steps: [] };
  const sentences = instructions.split(/(?<=[.!?])\s+/).filter(Boolean);
  const hook = sentences[0] ?? instructions;

  const rest = sentences.slice(1);
  if (rest.length === 0) return { hook, steps: [] };

  const stepPattern = /\d\.\s/;
  if (stepPattern.test(instructions)) {
    const parts = instructions.split(/\d\.\s/).filter(Boolean);
    return { hook: parts[0].trim(), steps: parts.slice(1).map((s) => s.trim()) };
  }

  return { hook, steps: rest.slice(0, 4) };
}

const FORMAT_CONFIG = {
  VIDEO: '🎬 Reel',
  IMAGE: '📷 Photo',
  CAROUSEL: '📑 Carousel',
};

const STATUS_CONFIG = {
  PENDING: { label: 'Pending', color: 'border border-outline-variant text-outline' },
  COMPLETED_MANUAL: { label: 'Done', color: 'bg-primary-fixed/30 text-primary border border-primary/30' },
  COMPLETED_AUTO: { label: 'Verified', color: 'bg-primary-fixed/30 text-primary border border-primary/30' },
  FAILED: { label: 'Missed', color: 'bg-error-container/30 text-error border border-error/30' },
};

function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [year, month, day] = parts.map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function TaskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();

  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');

  const loadTask = async () => {
    try {
      const res = await fetch('/api/dashboard/data');
      if (!res.ok) throw new Error('Failed to load playbook.');
      const data = await res.json();
      const found = data.tasks?.find((t: Task) => t.id === id);
      if (!found) throw new Error('Task not found.');
      setTask(found);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTask();
  }, [id]);

  const handleManualComplete = async () => {
    if (!task) return;
    setCompleting(true);
    setError('');
    try {
      const res = await fetch('/api/tasks/manual-complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId: task.id }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to complete task.');
      await loadTask();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setCompleting(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    setError('');
    try {
      const res = await fetch('/api/cron/verify-posts?force=true', { method: 'POST' });
      if (!res.ok) throw new Error('Sync failed. Please post and try again.');
      await loadTask();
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

  if (!task) {
    return (
      <div className="screen flex flex-col items-center justify-center p-6 text-center">
        <p className="font-body-md text-on-surface-variant mb-4">{error || 'Task not found.'}</p>
        <button
          onClick={() => router.back()}
          className="px-4 py-2 border border-outline-variant rounded-lg font-label-md text-label-md hover:bg-surface-container-low transition-colors cursor-pointer"
        >
          ← Back to Dashboard
        </button>
      </div>
    );
  }

  const { hook, steps } = parseInstructions(task.instructions);
  const isPending = task.status === 'PENDING';

  return (
    <div className="screen pb-[140px]">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm px-margin-page py-stack-md flex items-center border-b border-surface-dim">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-base text-secondary font-label-md text-label-md hover:text-primary transition-colors group cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px] group-hover:-translate-x-1 transition-transform">
            arrow_back
          </span>
          Back to Dashboard
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-margin-page py-stack-lg flex flex-col gap-stack-lg overflow-y-auto animate-fade-up">
        {/* Error Alert */}
        {error && (
          <div className="bg-error-container/30 border border-error/20 text-error p-3 rounded-lg font-body-md text-body-md shadow-sm">
            {error}
          </div>
        )}

        {/* Metadata Row */}
        <div className="flex flex-wrap items-center gap-gutter">
          <span className="font-label-sm text-label-sm text-outline uppercase tracking-wider">
            {formatDisplayDate(task.task_date)}
          </span>
          <span className="flex items-center gap-1 px-2 py-1 rounded bg-secondary-container text-on-secondary-container font-label-sm text-label-sm">
            {FORMAT_CONFIG[task.format]}
          </span>
          <span className={`px-2 py-1 rounded border font-label-sm text-label-sm ${STATUS_CONFIG[task.status].color}`}>
            {STATUS_CONFIG[task.status].label}
          </span>
        </div>

        {/* Title */}
        <h1 className="font-headline-lg text-headline-lg text-on-background">
          {task.title}
        </h1>

        {/* Suggested Hook */}
        {hook && (
          <div className="pl-stack-md py-stack-sm border-l-2 border-primary-container bg-gradient-to-r from-surface-container-low to-transparent rounded-r-lg">
            <p className="font-body-md text-body-md text-on-surface-variant italic leading-relaxed">
              "{hook}"
            </p>
          </div>
        )}

        {/* Execution Steps Section */}
        <section className="flex flex-col gap-stack-md mt-base">
          <h2 className="font-headline-sm text-headline-sm text-on-surface">Execution Steps</h2>
          <div className="flex flex-col gap-gutter">
            {steps.length > 0 ? (
              steps.map((step, i) => (
                <div
                  key={i}
                  className="flex gap-stack-md bg-surface p-stack-md rounded-lg border border-outline-variant shadow-[0_4px_12px_rgba(0,0,0,0.02)]"
                >
                  <div className="flex-shrink-0 w-7 h-7 rounded bg-surface-container-highest flex items-center justify-center font-label-md text-label-md text-on-surface font-semibold">
                    {i + 1}
                  </div>
                  <p className="font-body-md text-body-md text-on-surface pt-[3px] leading-relaxed">{step}</p>
                </div>
              ))
            ) : (
              <div className="flex gap-stack-md bg-surface p-stack-md rounded-lg border border-outline-variant shadow-[0_4px_12px_rgba(0,0,0,0.02)]">
                <p className="font-body-md text-body-md text-on-surface leading-relaxed">{task.instructions}</p>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Sticky Bottom Actions */}
      <div className="absolute bottom-0 left-0 w-full bg-background/95 backdrop-blur-md px-margin-page py-stack-md border-t border-surface-dim flex flex-col gap-base z-20 pb-[max(20px,env(safe-area-inset-bottom))]">
        {isPending ? (
          <>
            <button
              onClick={handleManualComplete}
              disabled={completing || syncing}
              className="w-full py-3 bg-primary-container text-on-primary-container font-label-md text-label-md rounded-lg border border-primary hover:opacity-90 transition-opacity flex justify-center items-center gap-2 shadow-[0_2px_8px_rgba(143,188,143,0.2)] cursor-pointer disabled:opacity-60"
            >
              {completing ? (
                <>
                  <span className="spinner border-t-white" />
                  Marking Done...
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px]">check_circle</span>
                  Mark as Done
                </>
              )}
            </button>
            <button
              onClick={handleSync}
              disabled={completing || syncing}
              className="w-full py-3 bg-transparent text-on-surface font-label-md text-label-md rounded-lg border border-outline-variant hover:bg-surface-container-low transition-colors flex justify-center items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {syncing ? (
                <>
                  <span className="spinner" />
                  Syncing Instagram...
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px]">open_in_new</span>
                  Check Instagram Post
                </>
              )}
            </button>
          </>
        ) : (
          <div className="w-full">
            {task.status === 'COMPLETED_MANUAL' && (
              <div className="bg-secondary-container/40 border border-secondary/20 rounded-lg p-stack-md text-center shadow-[0_4px_12px_rgba(0,0,0,0.02)]">
                <p className="font-headline-sm text-headline-sm font-semibold text-secondary flex items-center justify-center gap-1.5">
                  <span className="material-symbols-outlined font-headline-sm filled text-[20px]">check_circle</span>
                  Completed Manually
                </p>
                <p className="font-body-md text-body-md text-on-surface-variant mt-2 leading-relaxed">
                  Excellent work executing today's focus! Keep the consistency going.
                </p>
              </div>
            )}

            {task.status === 'COMPLETED_AUTO' && (
              <div className="bg-secondary-container/40 border border-secondary/20 rounded-lg p-stack-md text-center shadow-[0_4px_12px_rgba(0,0,0,0.02)]">
                <p className="font-headline-sm text-headline-sm font-semibold text-secondary flex items-center justify-center gap-1.5">
                  <span className="material-symbols-outlined font-headline-sm filled text-[20px]">verified</span>
                  ✓ Auto-Verified on Instagram
                </p>
                <p className="font-body-md text-body-md text-on-surface-variant mt-2 leading-relaxed">
                  We linked and verified your post! Consistency streak incremented.
                </p>
              </div>
            )}

            {task.status === 'FAILED' && (
              <div className="bg-error-container/30 border border-error/20 rounded-lg p-stack-md text-center shadow-[0_4px_12px_rgba(0,0,0,0.02)]">
                <p className="font-headline-sm text-headline-sm font-semibold text-error flex items-center justify-center gap-1.5">
                  <span className="material-symbols-outlined font-headline-sm text-[20px]">warning</span>
                  Consistency Streak Missed
                </p>
                <p className="font-body-md text-body-md text-on-surface-variant mt-2 leading-relaxed">
                  This task was not completed within the calendar window. Make it count today!
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
