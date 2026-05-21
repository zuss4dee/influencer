'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

type Step = 'niche' | 'connect' | 'loading';

const loadingMessages = [
  'Analyzing niche keywords...',
  'Drafting content hooks...',
  'Mapping optimal formats...',
  'Assembling your 7-Day Playbook...',
];

const presetTags = ['Coffee', 'Lifestyle', 'Fitness', 'Art', 'Tech', 'Wellness', 'Matcha'];

export default function OnboardingPage() {
  const router = useRouter();

  const [step, setStep] = useState<Step>('niche');
  const [niche, setNiche] = useState('');
  const [timezone, setTimezone] = useState('GMT');
  const [activePresets, setActivePresets] = useState<string[]>([]);
  const [loadingText, setLoadingText] = useState(loadingMessages[0]);
  const [textVisible, setTextVisible] = useState(true);
  const [error, setError] = useState('');

  // Manage loading text transition loop
  useEffect(() => {
    if (step !== 'loading') return;

    let index = 0;
    const interval = setInterval(() => {
      // Fade out
      setTextVisible(false);

      setTimeout(() => {
        // Change text and fade in
        index = (index + 1) % loadingMessages.length;
        setLoadingText(loadingMessages[index]);
        setTextVisible(true);
      }, 400);
    }, 2500);

    return () => clearInterval(interval);
  }, [step]);

  const handleTagToggle = (tag: string) => {
    let nextPresets: string[];
    if (activePresets.includes(tag)) {
      nextPresets = activePresets.filter((t) => t !== tag);
    } else {
      nextPresets = [...activePresets, tag];
    }
    setActivePresets(nextPresets);

    // Auto-update input with selected tag if empty or append
    if (niche.trim() === '') {
      setNiche(tag + ' content');
    }
  };

  const handleNicheSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!niche.trim()) {
      setError('Please specify a creative niche.');
      return;
    }
    setError('');
    setStep('connect');
  };

  const generatePlaybook = async (connectMode: 'demo' | 'instagram') => {
    setStep('loading');
    setError('');

    try {
      // 1. Create profile + generate 7-day plan
      const setupRes = await fetch('/api/profiles/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ niche, timezone }),
      });
      const data = await setupRes.json();
      if (!setupRes.ok || !data.success) {
        throw new Error(data.error || 'Setup failed.');
      }

      if (connectMode === 'demo') {
        // 2a. Auto-link a demo sandbox account silently
        const mockRes = await fetch('/api/auth/instagram/mock', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: 'dublin_roasters' }),
        });
        if (!mockRes.ok) throw new Error('Demo mode setup failed.');
        
        // Brief artificial delay for premium loading experience
        await new Promise((r) => setTimeout(r, 4500));
        router.push('/home');
      } else {
        // 2b. Send user to real Instagram OAuth
        await new Promise((r) => setTimeout(r, 3000));
        window.location.href = '/api/auth/instagram';
      }
    } catch (err: any) {
      setError(err.message || 'Something went wrong. Please try again.');
      setStep('niche');
    }
  };

  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col items-center selection:bg-primary-container selection:text-on-primary-container">
      <main className="w-full max-w-[480px] min-h-screen relative flex flex-col bg-surface shadow-[0_0_40px_rgba(0,0,0,0.02)] overflow-hidden">
        
        {/* Header */}
        <header className="flex justify-center items-center w-full px-margin-page h-16 bg-background">
          <span className="font-headline-lg text-headline-lg font-semibold text-primary">Babes</span>
        </header>

        {/* ── STATE 1: Niche Input Form ──────────────────────── */}
        {step === 'niche' && (
          <section className="flex-1 flex flex-col px-margin-page py-stack-lg animate-fade-up">
            <div className="mb-stack-lg">
              <h1 className="font-headline-md text-headline-md text-on-surface mb-stack-sm">Define your focus</h1>
              <p className="font-body-md text-body-md text-on-surface-variant">We'll tailor your playbook based on these details.</p>
            </div>

            <form onSubmit={handleNicheSubmit} className="flex flex-col gap-stack-md flex-1">
              {/* Niche Input */}
              <div className="flex flex-col gap-stack-sm">
                <label className="font-label-md text-label-md text-on-surface" htmlFor="niche">Creative Niche</label>
                <input
                  id="niche"
                  type="text"
                  value={niche}
                  onChange={(e) => {
                    setNiche(e.target.value);
                    setError('');
                  }}
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded-xl px-4 py-3 font-body-md text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all shadow-[0_2px_12px_rgba(0,0,0,0.02)]"
                  placeholder="e.g., Dublin Organic Coffee"
                  maxLength={80}
                  autoFocus
                />
              </div>

              {/* Preset Tags */}
              <div className="flex flex-col gap-stack-sm mt-base">
                <label className="font-label-md text-label-md text-on-surface">Quick Select (Optional)</label>
                <div className="flex flex-wrap gap-2">
                  {presetTags.map((tag) => {
                    const isActive = activePresets.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleTagToggle(tag)}
                        className="rounded-lg border border-outline-variant px-3 py-2 font-label-md text-label-md text-on-surface-variant hover:bg-surface-container transition-colors"
                        style={{
                          backgroundColor: isActive ? 'var(--color-primary-container)' : 'transparent',
                          color: isActive ? 'var(--color-on-primary-container)' : 'var(--color-on-surface-variant)',
                          borderColor: isActive ? 'var(--color-primary-container)' : 'var(--color-outline-variant)',
                        }}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Timezone Dropdown */}
              <div className="flex flex-col gap-stack-sm mt-base">
                <label className="font-label-md text-label-md text-on-surface" htmlFor="timezone">Primary Timezone</label>
                <div className="relative">
                  <select
                    id="timezone"
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="w-full bg-surface-container-lowest border border-outline-variant rounded-xl px-4 py-3 pr-10 font-body-md text-body-md text-on-surface appearance-none focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all shadow-[0_2px_12px_rgba(0,0,0,0.02)]"
                  >
                    <option value="GMT">GMT (London/Dublin)</option>
                    <option value="EST">EST (New York)</option>
                    <option value="PST">PST (Los Angeles)</option>
                    <option value="CET">CET (Paris/Berlin)</option>
                    <option value="JST">JST (Tokyo)</option>
                  </select>
                  <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-outline pointer-events-none">expand_more</span>
                </div>
              </div>

              {error && (
                <div className="p-3 bg-error-container/30 border border-error/20 text-error rounded-lg font-body-md text-body-md">
                  {error}
                </div>
              )}

              {/* Spacer to push button down */}
              <div className="flex-1" />

              {/* Submit */}
              <button
                type="submit"
                className="w-full bg-primary text-on-primary rounded-xl py-4 mt-stack-lg font-headline-sm text-headline-sm flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98] transition-all shadow-[0_4px_16px_rgba(62,104,66,0.15)]"
              >
                Generate Playbook
                <span className="material-symbols-outlined">arrow_forward</span>
              </button>
            </form>
          </section>
        )}

        {/* ── STATE 2: Connect Instagram Option ───────────────── */}
        {step === 'connect' && (
          <section className="flex-1 flex flex-col px-margin-page py-stack-lg animate-fade-up">
            <button
              type="button"
              onClick={() => setStep('niche')}
              className="flex items-center gap-base text-secondary font-label-md text-label-md hover:text-primary transition-colors group mb-stack-lg self-start"
            >
              <span className="material-symbols-outlined text-[18px] group-hover:-translate-x-1 transition-transform">arrow_back</span>
              Back
            </button>

            <div className="mb-stack-lg">
              <span className="font-label-sm text-label-sm text-primary uppercase tracking-wider">Step 2 of 2</span>
              <h1 className="font-headline-md text-headline-md text-on-surface mt-1 mb-stack-sm">Connect Instagram</h1>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Link your Instagram account to enable automatic task verification through posts.
              </p>
            </div>

            <div className="flex flex-col gap-stack-md flex-1">
              <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
                <p className="font-label-sm text-label-sm text-outline uppercase tracking-wider">Your niche setup</p>
                <h3 className="font-headline-sm text-headline-sm text-on-surface mt-1">{niche}</h3>
                <span className="font-label-md text-label-md text-on-surface-variant mt-2 block">Timezone: {timezone}</span>
              </div>

              <div className="flex-1" />

              <div className="flex flex-col gap-3">
                <button
                  onClick={() => generatePlaybook('instagram')}
                  className="w-full bg-primary text-on-primary rounded-xl py-4 font-headline-sm text-headline-sm flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98] transition-all shadow-[0_4px_16px_rgba(62,104,66,0.15)]"
                >
                  <span className="material-symbols-outlined">link</span>
                  Connect Real Instagram
                </button>

                <div className="flex items-center gap-3 my-2">
                  <div className="flex-1 h-[1px] bg-outline-variant/50" />
                  <span className="font-label-sm text-label-sm text-outline uppercase tracking-widest">or</span>
                  <div className="flex-1 h-[1px] bg-outline-variant/50" />
                </div>

                <button
                  onClick={() => generatePlaybook('demo')}
                  className="w-full bg-surface-container-lowest text-on-background border border-outline-variant rounded-xl py-4 font-headline-sm text-headline-sm flex items-center justify-center gap-2 hover:bg-surface-container-low active:scale-[0.98] transition-all"
                >
                  <span className="material-symbols-outlined">science</span>
                  Explore in Sandbox Mode
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ── STATE 3: Loading Playbook Generator ────────────── */}
        {step === 'loading' && (
          <section className="flex-1 flex flex-col items-center justify-center px-margin-page pb-20 animate-fade-up">
            <div className="relative w-32 h-32 flex items-center justify-center mb-stack-lg">
              {/* Outer faint pulse */}
              <div className="absolute inset-0 rounded-full border border-primary-container animate-loader-ring" />
              {/* Inner solid circle */}
              <div className="absolute inset-4 rounded-full bg-surface-container flex items-center justify-center shadow-[0_4px_24px_rgba(0,0,0,0.04)]">
                <span className="material-symbols-outlined text-primary text-4xl animate-pulse">auto_awesome</span>
              </div>
            </div>

            {/* Dynamic rotating text with fade animation */}
            <div className="h-8 relative w-full text-center flex items-center justify-center">
              <p
                className={`font-headline-sm text-headline-sm text-on-surface text-transition absolute w-full ${
                  textVisible ? 'text-visible' : 'text-hidden'
                }`}
              >
                {loadingText}
              </p>
            </div>
            <p className="font-body-md text-body-md text-outline mt-stack-sm">This usually takes about 10 seconds.</p>
          </section>
        )}

      </main>
    </div>
  );
}
