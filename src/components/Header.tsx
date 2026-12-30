import type { User } from 'firebase/auth';
import { LogIn, LogOut } from 'lucide-react';
import type { TabId } from '../types';
import { LogoWithGlow } from './LogoWithGlow';

interface HeaderProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  user: User | null;
  isAdmin: boolean;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: { id: TabId; label: string }[] = [
  { id: 'map', label: 'Peta Denah' },
  { id: 'directory', label: 'Data Warga' },
  { id: 'dues', label: 'Iuran' },
  { id: 'activities', label: 'Kegiatan' },
  { id: 'documentation', label: 'Dokumentasi' },
];

export function Header({
  activeTab,
  onTabChange,
  user,
  isAdmin,
  authLoading,
  onSignIn,
  onSignOut,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#041b14]/70 backdrop-blur-md border-b border-emerald-400/15">
      <div className="max-w-[1400px] mx-auto px-4 md:px-6 h-16 md:h-[72px] flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Single-line wordmark with emblem */}
        <button
          type="button"
          onClick={() => onTabChange('map')}
          className="inline-flex items-center gap-2.5 text-base md:text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded"
        >
          <LogoWithGlow className="h-11 md:h-[54px]" showLightEffect={false} />
          <span className="flex flex-col items-center text-center leading-tight">
            <span>Denah Warga Blok M7 &amp; M8</span>
            <span className="text-[10px] md:text-[11px] font-medium tracking-wide text-emerald-200/80 mt-0.5">
              Grand Permata Residence
            </span>
          </span>
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-6"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded-sm ${
                  active
                    ? 'text-emerald-300'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-amber-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              disabled={authLoading}
              title={isAdmin ? `Admin: ${user.email ?? ''}` : user.email ?? ''}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-emerald-100 bg-emerald-900/60 border border-emerald-400/20 hover:bg-emerald-800/70 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:opacity-50"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>Keluar</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={authLoading}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:opacity-50"
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" />
              <span>Masuk Admin</span>
            </button>
          )}
        </div>
      </div>

      {/* Compact mobile nav bar */}
      <nav
        aria-label="Navigasi seluler"
        className="md:hidden flex items-center gap-1 overflow-x-auto px-4 border-t border-emerald-400/10 bg-[#041610]/50"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`relative py-2.5 px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                active ? 'text-emerald-300' : 'text-slate-300'
              }`}
            >
              {item.label}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-2 bottom-0 h-0.5 bg-amber-400"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
