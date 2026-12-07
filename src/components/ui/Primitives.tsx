import React from 'react';
import {
  Bus,
  Car,
  TrainFront,
  Ship,
  Plane,
  TramFront,
  Navigation,
  X,
} from 'lucide-react';
import type { TransportMode } from '../../types/larga';
import { TRANSPORT_MODE_META } from '../../utils/format';

export const ModeIcon: React.FC<{ mode: TransportMode; className?: string }> = ({
  mode,
  className = 'w-4 h-4',
}) => {
  switch (mode) {
    case 'bus':
      return <Bus className={className} />;
    case 'jeepney':
      return <TramFront className={className} />;
    case 'taxi':
      return <Car className={className} />;
    case 'train':
      return <TrainFront className={className} />;
    case 'ferry':
      return <Ship className={className} />;
    case 'airplane':
      return <Plane className={className} />;
    default:
      return <Navigation className={className} />;
  }
};

export const ModeBadge: React.FC<{ mode: TransportMode }> = ({ mode }) => {
  const meta = TRANSPORT_MODE_META[mode] ?? TRANSPORT_MODE_META.other;
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]">
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: meta.color }}
      />
      <ModeIcon mode={mode} className="w-3 h-3 text-[var(--text-secondary)]" />
      {meta.label}
    </span>
  );
};

/**
 * Pill segmented toggle directly matching the user's attached reference image:
 * rounded-full outer border, crisp active pill with inverted high-contrast text.
 */
export function PillToggle<T extends string>({
  options,
  value,
  onChange,
  size = 'md',
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (val: T) => void;
  size?: 'sm' | 'md';
}) {
  return (
    <div
      className="inline-flex items-center rounded-full border border-[var(--border-strong)] p-0.5 bg-[var(--bg-canvas)]"
      role="radiogroup"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            className={`rounded-full font-medium transition-all cursor-pointer ${
              size === 'sm' ? 'px-3 py-1 text-xs' : 'px-4 py-1.5 text-sm'
            } ${
              active
                ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
}> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors ${
      checked
        ? 'bg-[var(--pill-active-bg)] border-[var(--pill-active-bg)]'
        : 'bg-[var(--bg-elevated)] border-[var(--border-strong)]'
    }`}
  >
    <span
      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full transition-transform mt-0.5 ${
        checked
          ? 'translate-x-5.5 bg-[var(--pill-active-fg)]'
          : 'translate-x-0.5 bg-[var(--text-secondary)]'
      }`}
    />
  </button>
);

export const SectionHeader: React.FC<{
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}> = ({ title, subtitle, action }) => (
  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b-[1.5px] border-[var(--border-hairline)]">
    <div>
      <h1 className="font-sketch text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
        <span className="ink-highlight">{title}</span>
      </h1>
      {subtitle && (
        <p className="text-sm text-[var(--text-secondary)] mt-1.5">{subtitle}</p>
      )}
    </div>
    {action && <div className="flex items-center gap-2 flex-wrap">{action}</div>}
  </div>
);

export const StatCard: React.FC<{
  label: string;
  value: string;
  sublabel?: string;
  icon?: React.ReactNode;
  onClick?: () => void;
}> = ({ label, value, sublabel, icon, onClick }) => {
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`larga-surface rounded-xl p-4 text-left w-full ${
        onClick ? 'cursor-pointer hover:border-[var(--border-strong)] transition-colors' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
          {label}
        </span>
        {icon && <span className="text-[var(--text-muted)]">{icon}</span>}
      </div>
      <div className="mt-2 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
        {value}
      </div>
      {sublabel && (
        <div className="mt-1 text-xs text-[var(--text-secondary)]">{sublabel}</div>
      )}
    </Wrapper>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}> = ({ open, onClose, title, subtitle, children, maxWidthClass = 'max-w-lg' }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className={`larga-surface rounded-2xl w-full ${maxWidthClass} max-h-[90vh] overflow-y-auto p-6`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">{title}</h2>
            {subtitle && (
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="larga-surface rounded-xl p-10 text-center flex flex-col items-center justify-center">
    <div className="w-11 h-11 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--text-secondary)] mb-3">
      {icon}
    </div>
    <h3 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
    <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-sm">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);
