'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const tabs = [
  {
    href: '/home',
    label: 'Home',
    icon: 'home',
  },
  {
    href: '/weekly',
    label: 'Weekly',
    icon: 'calendar_view_week',
  },
  {
    href: '/reminders',
    label: 'Reminders',
    icon: 'notifications',
  },
  {
    href: '/settings',
    label: 'Settings',
    icon: 'settings',
  },
];

export default function BottomNav() {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === '/home') return pathname === '/home' || pathname.startsWith('/home/');
    return pathname === href;
  };

  return (
    <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] flex justify-around items-center py-stack-md bg-surface/90 backdrop-blur-md px-margin-page shadow-[0_-2px_12px_rgba(0,0,0,0.04)] z-50 border-t border-outline-variant/30">
      {tabs.map((tab) => {
        const active = isActive(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`flex flex-col items-center justify-center transition-all p-2 rounded-lg min-w-[64px] ${
              active
                ? 'text-primary font-semibold transform scale-95 duration-200'
                : 'text-on-surface-variant hover:bg-surface-container-low transition-colors'
            }`}
            aria-label={tab.label}
            aria-current={active ? 'page' : undefined}
          >
            <span
              className={`material-symbols-outlined mb-1 text-[24px] ${active ? 'filled' : ''}`}
              style={{ fontVariationSettings: active ? "'FILL' 1" : "'FILL' 0" }}
            >
              {tab.icon}
            </span>
            <span className="font-label-sm text-label-sm">{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

