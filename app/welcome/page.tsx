'use client';

import Link from 'next/link';

export default function WelcomePage() {
  return (
    <div className="min-h-screen bg-background text-on-background font-body-md antialiased flex justify-center">
      <main className="w-full max-w-[480px] min-h-screen flex flex-col relative bg-surface overflow-hidden shadow-[0_0_40px_rgba(0,0,0,0.02)]">
        {/* Ambient Background Flare */}
        <div className="absolute top-[-10%] left-[-10%] w-72 h-72 bg-primary-container rounded-full blur-[100px] opacity-10 pointer-events-none" />

        {/* Header */}
        <header className="bg-background flex justify-between items-center w-full px-margin-page h-16 max-w-[480px] mx-auto z-10">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary filled" style={{ fontSize: '24px' }}>spa</span>
            <span className="font-headline-lg text-headline-lg font-semibold text-primary tracking-tight flex items-baseline gap-1">
              Babes <span className="font-body-md text-body-md text-outline font-normal">Idea</span>
            </span>
          </div>
          {/* Empty to balance */}
          <div className="w-6 h-6" />
        </header>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-margin-page pt-stack-lg flex flex-col justify-center pb-12">
          <div className="flex flex-col items-center text-center max-w-sm mx-auto space-y-12">
            <div className="space-y-6">
              <h1 className="font-headline-lg text-[44px] leading-[1.1] text-on-surface tracking-tighter">
                Consistent <br />creators <span className="text-primary italic">win.</span>
              </h1>
              <p className="font-body-lg text-body-lg text-on-surface-variant leading-relaxed">
                Stop guessing. Start executing. Your intellectual focus deserves a disciplined roadmap.
              </p>
            </div>

            <div className="w-full pt-12">
              <Link
                href="/onboarding"
                className="w-full bg-primary text-on-primary font-headline-sm text-headline-sm py-4 px-6 rounded-lg border border-[#7ea97e] flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98] transition-all duration-200 group shadow-[0_4px_12px_rgba(143,188,143,0.2)]"
              >
                Create My Playbook
                <span className="material-symbols-outlined text-lg group-hover:translate-x-1 transition-transform">
                  arrow_forward
                </span>
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
