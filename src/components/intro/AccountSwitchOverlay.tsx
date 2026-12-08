import React, { useEffect, useRef, useState } from 'react';
import { Plane, ShieldCheck, CheckCircle2 } from 'lucide-react';

interface AccountSwitchOverlayProps {
  mode?: 'switch' | 'signout';
  targetName: string;
  targetHandle: string;
  targetAvatarUrl?: string;
  targetInitials: string;
  /** When false, the overlay holds at 100% until data is ready (e.g. Google OAuth cloud hydration). */
  ready?: boolean;
  /** Fired once at 100% while the overlay is still fully opaque, so the underlying screen swaps invisibly behind it. */
  onMidpoint?: () => void;
  /** Fired once after the exit fade finishes to unmount the overlay. */
  onComplete: () => void;
}

/**
 * Smooth, kinetic Boarding-Gate & Ink-Stamp Passport Transition
 * played when switching accounts or signing out to the Login screen.
 */
export const AccountSwitchOverlay: React.FC<AccountSwitchOverlayProps> = ({
  mode = 'switch',
  targetName,
  targetHandle,
  targetAvatarUrl,
  targetInitials,
  ready = true,
  onMidpoint,
  onComplete,
}) => {
  const isSignOut = mode === 'signout';
  const [phase, setPhase] = useState<'enter' | 'travel' | 'stamped' | 'exit'>('enter');
  const [progress, setProgress] = useState(0);

  const onMidpointRef = useRef(onMidpoint);
  const onCompleteRef = useRef(onComplete);
  const readyRef = useRef(ready);
  onMidpointRef.current = onMidpoint;
  onCompleteRef.current = onComplete;
  readyRef.current = ready;

  useEffect(() => {
    const duration = 1450;
    const start = performance.now();
    let rafId = 0;
    let swapTimer = 0;
    let doneTimer = 0;
    let midpointFired = false;

    const enterTimer = window.setTimeout(() => setPhase('travel'), 40);
    const stampTimer = window.setTimeout(() => setPhase('stamped'), 980);

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // Smooth cubic ease-out curve for the gliding plane & track
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(eased * 100);
      if (t >= 1) {
        if (!midpointFired) {
          midpointFired = true;
          onMidpointRef.current?.();
        }
        // Brief beat so the new screen commits underneath; hold here until data is ready
        const finishWhenReady = () => {
          if (!readyRef.current) {
            swapTimer = window.setTimeout(finishWhenReady, 120);
            return;
          }
          swapTimer = window.setTimeout(() => {
            setPhase('exit');
            doneTimer = window.setTimeout(() => {
              onCompleteRef.current();
            }, 340);
          }, 80);
        };
        finishWhenReady();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(enterTimer);
      clearTimeout(stampTimer);
      clearTimeout(swapTimer);
      clearTimeout(doneTimer);
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 z-[2200] bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center p-4 sm:p-8 transition-all duration-350 ${
        phase === 'exit' ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
      style={{
        backgroundImage:
          'radial-gradient(color-mix(in srgb, var(--text-primary) 10%, transparent) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
      }}
    >
      <style>{`
        @keyframes larga-switch-stamp {
          0% { transform: scale(1.9) rotate(-18deg); opacity: 0; }
          60% { transform: scale(0.92) rotate(-6deg); opacity: 1; }
          100% { transform: scale(1) rotate(-7deg); opacity: 1; }
        }
        @keyframes larga-switch-ripple {
          0% { transform: scale(0.75); opacity: 0.7; }
          100% { transform: scale(1.75); opacity: 0; }
        }
        .larga-sw-stamp { animation: larga-switch-stamp 0.42s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .larga-sw-ripple { animation: larga-switch-ripple 0.9s ease-out forwards; }
      `}</style>

      {/* Spring-Animated Boarding Pass / Passport Card */}
      <div
        className={`w-full max-w-lg larga-surface rounded-3xl p-6 sm:p-8 relative overflow-hidden transition-all duration-500 ease-out ${
          phase === 'enter'
            ? 'opacity-0 translate-y-6 scale-95'
            : phase === 'exit'
              ? 'opacity-0 -translate-y-4 scale-105'
              : 'opacity-100 translate-y-0 scale-100'
        }`}
      >
        {/* Double hairline border + corner crop marks */}
        <div className="pointer-events-none absolute inset-2.5 rounded-2xl border border-[var(--border-hairline)]" />
        <div className="pointer-events-none absolute top-4 left-4 w-4 h-4 border-t-2 border-l-2 border-[var(--border-strong)] opacity-55" />
        <div className="pointer-events-none absolute top-4 right-4 w-4 h-4 border-t-2 border-r-2 border-[var(--border-strong)] opacity-55" />
        <div className="pointer-events-none absolute bottom-4 left-4 w-4 h-4 border-b-2 border-l-2 border-[var(--border-strong)] opacity-55" />
        <div className="pointer-events-none absolute bottom-4 right-4 w-4 h-4 border-b-2 border-r-2 border-[var(--border-strong)] opacity-55" />

        <div className="relative z-10 flex flex-col items-center text-center space-y-5">
          {/* Top Gate Status Pill */}
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono-code font-bold uppercase tracking-widest bg-[var(--bg-elevated)] border border-[var(--border-strong)]">
            <ShieldCheck className="w-3.5 h-3.5" />
            {isSignOut
              ? phase === 'stamped' || phase === 'exit'
                ? 'PASSPORT LOCKED'
                : 'SIGNING OUT OF PASSPORT'
              : phase === 'stamped' || phase === 'exit'
                ? 'PASSPORT VERIFIED'
                : 'BOARDING NEW PASSPORT'}
          </span>

          {/* Rotating Astrolabe Ring + Traveler Photo */}
          <div className="relative w-28 h-28 flex items-center justify-center">
            <svg
              viewBox="0 0 160 160"
              className="animate-[spin_8s_linear_infinite] absolute inset-0 w-full h-full text-[var(--text-primary)] opacity-50"
              fill="none"
            >
              <circle cx="80" cy="80" r="74" stroke="currentColor" strokeWidth="2" strokeDasharray="5 7" />
              <circle cx="80" cy="6" r="4" fill="currentColor" />
              <circle cx="154" cy="80" r="3" fill="currentColor" />
              <circle cx="80" cy="154" r="4" fill="currentColor" />
              <circle cx="6" cy="80" r="3" fill="currentColor" />
            </svg>
            <div className="w-20 h-20 rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[3px] border-[var(--border-strong)] shadow-[4px_5px_0px_var(--border-hairline)] flex items-center justify-center font-sketch font-bold text-3xl overflow-hidden">
              {targetAvatarUrl ? (
                <img src={targetAvatarUrl} alt={targetName} className="w-full h-full object-cover" />
              ) : (
                targetInitials
              )}
            </div>
          </div>

          {/* Traveler Name & Handle */}
          <div className="space-y-1">
            <h2 className="font-sketch text-4xl sm:text-5xl font-bold leading-none">
              <span className="ink-highlight">{targetName}</span>
            </h2>
            <div className="font-mono-code text-xs text-[var(--text-secondary)]">
              {targetHandle} · SHA-256 Chain Ready
            </div>
          </div>

          {/* Animated Gliding Plane Along Dashed Route Track */}
          <div className="w-full max-w-sm pt-2 space-y-2">
            <div className="relative h-8 flex items-center">
              {/* Origin dot */}
              <span className="w-3 h-3 rounded-full border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] z-10 shrink-0" />
              {/* Dashed route line + solid filled trail */}
              <div className="relative flex-1 mx-2 h-0.5 border-t-2 border-dashed border-[var(--border-strong)]/35">
                <div
                  className="absolute left-0 -top-[2px] h-[2px] bg-[var(--text-primary)]"
                  style={{ width: `${progress}%` }}
                />
                {/* Gliding Plane Icon */}
                <div
                  className="absolute -top-3.5 -translate-x-1/2 w-7 h-7 rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border border-[var(--border-strong)] flex items-center justify-center shadow-[2px_2px_0px_var(--border-hairline)]"
                  style={{ left: `${progress}%` }}
                >
                  <Plane className="w-3.5 h-3.5 rotate-45" />
                </div>
              </div>
              {/* Destination dot */}
              <span
                className={`w-3 h-3 rounded-full border-2 border-[var(--border-strong)] z-10 shrink-0 transition-colors ${
                  progress > 95 ? 'bg-[var(--text-primary)]' : 'bg-[var(--bg-surface)]'
                }`}
              />
            </div>

            <div className="flex items-center justify-between text-[10px] font-mono-code text-[var(--text-muted)]">
              <span>{isSignOut ? 'SECURING SHA-256 CHAIN' : 'LOADING TRIPS & CHAIN'}</span>
              <span>{Math.round(progress)}%</span>
            </div>
          </div>
        </div>

        {/* Tactile Ink Stamp Drop when loaded */}
        {(phase === 'stamped' || phase === 'exit') && (
          <div className="larga-sw-stamp absolute right-6 top-6 z-20">
            <div className="larga-sw-ripple absolute inset-0 rounded-xl border-2 border-[var(--border-strong)] pointer-events-none" />
            <div className="px-3 py-1 rounded-xl border-2 border-[var(--border-strong)] bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] font-mono-code text-[10px] font-extrabold tracking-widest uppercase inline-flex items-center gap-1 shadow-[3px_3px_0px_var(--border-hairline)]">
              <CheckCircle2 className="w-3 h-3" />
              {isSignOut ? 'DEPARTED' : 'BOARDED'}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
