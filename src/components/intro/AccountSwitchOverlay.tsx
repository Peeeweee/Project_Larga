import React, { useEffect, useState } from 'react';
import { Bus, TramFront, TrainFront, Ship, Plane, ShieldCheck, Compass } from 'lucide-react';

interface AccountSwitchOverlayProps {
  targetName: string;
  targetHandle: string;
  targetAvatarUrl?: string;
  targetInitials: string;
  onComplete: () => void;
}

/**
 * Crisp 1.4-second Scene-4-style Passport Cover transition played when
 * switching between Larga accounts.
 */
export const AccountSwitchOverlay: React.FC<AccountSwitchOverlayProps> = ({
  targetName,
  targetHandle,
  targetAvatarUrl,
  targetInitials,
  onComplete,
}) => {
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const duration = 1250;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const pct = Math.min(100, ((now - start) / duration) * 100);
      setProgress(pct);
      if (pct >= 100) {
        setFading(true);
        window.setTimeout(onComplete, 260);
        return;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onComplete]);

  return (
    <div
      className={`fixed inset-0 z-[2200] bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center p-4 sm:p-8 transition-opacity duration-250 ${
        fading ? 'opacity-0' : 'opacity-100'
      }`}
      style={{
        backgroundImage:
          'radial-gradient(color-mix(in srgb, var(--text-primary) 9%, transparent) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
      }}
    >
      <div className="w-full max-w-xl larga-surface rounded-3xl p-6 sm:p-10 relative overflow-hidden text-center">
        {/* Double Hairline Passport Border + Corner Crop Marks */}
        <div className="pointer-events-none absolute inset-3 rounded-2xl border border-[var(--border-hairline)]" />
        <div className="pointer-events-none absolute top-5 left-5 w-4 h-4 border-t-2 border-l-2 border-[var(--border-strong)] opacity-55" />
        <div className="pointer-events-none absolute top-5 right-5 w-4 h-4 border-t-2 border-r-2 border-[var(--border-strong)] opacity-55" />
        <div className="pointer-events-none absolute bottom-5 left-5 w-4 h-4 border-b-2 border-l-2 border-[var(--border-strong)] opacity-55" />
        <div className="pointer-events-none absolute bottom-5 right-5 w-4 h-4 border-b-2 border-r-2 border-[var(--border-strong)] opacity-55" />

        {/* Corner Stamps */}
        <div className="hidden sm:flex flex-col items-center justify-center absolute top-7 left-7 w-16 h-16 rounded-full border-[1.5px] border-dashed border-[var(--border-strong)]/55 text-[8px] font-mono-code font-bold uppercase text-[var(--text-secondary)] -rotate-12">
          <span>PASS</span>
          <span>SWITCH</span>
        </div>
        <div className="hidden sm:flex items-center gap-1 absolute top-8 right-7 px-2.5 py-1 rounded-xl border-[1.5px] border-[var(--border-strong)]/60 text-[8px] font-mono-code font-bold uppercase bg-[var(--bg-elevated)] rotate-6">
          <ShieldCheck className="w-3 h-3" /> SHA-256
        </div>

        <div className="relative z-10 flex flex-col items-center space-y-4 py-2">
          {/* Rotating Astrolabe Ring around Target Account Avatar / L! */}
          <div className="relative w-28 h-28 flex items-center justify-center">
            <svg
              viewBox="0 0 160 160"
              className="animate-[spin_10s_linear_infinite] absolute inset-0 w-full h-full text-[var(--text-primary)] opacity-45"
              fill="none"
            >
              <circle cx="80" cy="80" r="74" stroke="currentColor" strokeWidth="1.8" strokeDasharray="4 6" />
              <circle cx="80" cy="6" r="3.5" fill="currentColor" />
              <circle cx="154" cy="80" r="2.5" fill="currentColor" />
              <circle cx="80" cy="154" r="3.5" fill="currentColor" />
              <circle cx="6" cy="80" r="2.5" fill="currentColor" />
            </svg>
            <div className="w-20 h-20 rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[3px] border-[var(--border-strong)] shadow-[3px_5px_0px_var(--border-hairline)] flex items-center justify-center font-sketch font-bold text-3xl overflow-hidden">
              {targetAvatarUrl ? (
                <img src={targetAvatarUrl} alt={targetName} className="w-full h-full object-cover" />
              ) : (
                targetInitials
              )}
            </div>
          </div>

          <div className="space-y-1">
            <div className="font-mono-code text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
              LOADING TRAVEL PASSPORT
            </div>
            <h2 className="font-sketch text-4xl sm:text-5xl font-bold leading-tight">
              <span className="ink-highlight">{targetName}</span>
            </h2>
            <p className="font-mono-code text-xs text-[var(--text-secondary)]">{targetHandle}</p>
          </div>

          {/* 5-Mode Transit Pill Ribbon */}
          <div className="flex items-center justify-center gap-1.5 flex-wrap">
            {[
              { icon: <Bus className="w-3 h-3" />, label: 'Bus' },
              { icon: <TramFront className="w-3 h-3" />, label: 'Jeepney' },
              { icon: <TrainFront className="w-3 h-3" />, label: 'Rail' },
              { icon: <Ship className="w-3 h-3" />, label: 'Ferry' },
              { icon: <Plane className="w-3 h-3" />, label: 'Flight' },
            ].map((m) => (
              <span
                key={m.label}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--text-primary)]"
              >
                {m.icon}
                {m.label}
              </span>
            ))}
          </div>

          {/* Crisp Progress Bar */}
          <div className="w-full max-w-xs pt-2 space-y-1.5">
            <div className="h-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] overflow-hidden">
              <div
                className="h-full bg-[var(--text-primary)] transition-[width] duration-75"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[9px] font-mono-code text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1">
                <Compass className="w-3 h-3" /> LARGA PASSPORT
              </span>
              <span>{Math.round(progress)}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
