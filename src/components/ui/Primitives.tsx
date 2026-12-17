import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bus,
  Car,
  TrainFront,
  Ship,
  Plane,
  TramFront,
  Navigation,
  X,
  ChevronDown,
  Check,
  Search,
  AlertTriangle,
  Trash2,
  RotateCcw,
  Pencil,
  Archive,
  ShieldCheck,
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
      className="inline-flex items-center shrink-0 rounded-full border border-[var(--border-strong)] p-0.5 bg-[var(--bg-canvas)]"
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
            className={`rounded-full font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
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

export interface LargaSelectOption {
  value: string;
  label: string;
  sublabel?: string;
  badge?: string;
  icon?: React.ReactNode;
}

/**
 * Custom branded Black & White ink-sketch dropdown with optional search,
 * sublabels, badges, and icons — replaces generic native <select> menus.
 */
export const LargaSelect: React.FC<{
  value: string;
  onChange: (value: string) => void;
  options: LargaSelectOption[];
  placeholder?: string;
  searchable?: boolean;
}> = ({ value, onChange, options, placeholder = 'Select...', searchable = false }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const filtered =
    searchable && query.trim()
      ? options.filter((o) =>
          `${o.label} ${o.sublabel || ''} ${o.badge || ''}`
            .toLowerCase()
            .includes(query.toLowerCase())
        )
      : options;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setQuery('');
        }}
        className="larga-input w-full px-3 py-2.5 rounded-xl text-left flex items-center justify-between gap-2 cursor-pointer"
      >
        <span className="flex items-center gap-2 min-w-0">
          {selected?.icon && <span className="shrink-0">{selected.icon}</span>}
          <span className="truncate font-semibold text-xs text-[var(--text-primary)]">
            {selected ? selected.label : placeholder}
          </span>
          {selected?.sublabel && (
            <span className="hidden sm:inline truncate text-[11px] text-[var(--text-muted)]">
              · {selected.sublabel}
            </span>
          )}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[var(--text-secondary)] shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 z-50 larga-surface rounded-2xl p-1.5 max-h-60 flex flex-col">
          {searchable && (
            <div className="relative mb-1.5 px-1 pt-0.5">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search..."
                autoFocus
                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
              />
            </div>
          )}

          <div className="overflow-y-auto space-y-0.5 pr-0.5">
            {filtered.length === 0 ? (
              <div className="py-4 text-center text-xs text-[var(--text-muted)]">
                No matches found
              </div>
            ) : (
              filtered.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`w-full px-2.5 py-2 rounded-xl text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)]'
                        : 'hover:bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {opt.icon && <span className="shrink-0">{opt.icon}</span>}
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{opt.label}</div>
                        {opt.sublabel && (
                          <div
                            className={`text-[10px] truncate ${
                              isSelected ? 'opacity-75' : 'text-[var(--text-muted)]'
                            }`}
                          >
                            {opt.sublabel}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {opt.badge && (
                        <span
                          className={`text-[10px] font-mono-code font-bold px-1.5 py-0.5 rounded-full ${
                            isSelected
                              ? 'bg-[var(--pill-active-fg)]/15 text-[var(--pill-active-fg)]'
                              : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-hairline)]'
                          }`}
                        >
                          {opt.badge}
                        </span>
                      )}
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}> = ({ open, onClose, title, subtitle, children, maxWidthClass = 'max-w-xl' }) => {
  if (!open) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className={`larga-surface rounded-3xl w-full ${maxWidthClass} max-h-[90vh] overflow-y-auto p-6`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b-[1.5px] border-[var(--border-hairline)]">
          <div>
            <h2 className="font-sketch text-3xl font-bold text-[var(--text-primary)] leading-tight">
              <span className="ink-highlight">{title}</span>
            </h2>
            {subtitle && (
              <p className="text-xs text-[var(--text-secondary)] mt-1">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full border-[1.5px] border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>,
    document.body
  );
};

export type ConfirmActionType = 'delete' | 'refund' | 'edit' | 'archive' | 'transaction';

const CONFIRM_ACTION_META: Record<
  ConfirmActionType,
  { badge: string; icon: React.ReactNode; defaultConfirmLabel: string }
> = {
  delete: {
    badge: 'PERMANENT DELETE',
    icon: <Trash2 className="w-5 h-5" />,
    defaultConfirmLabel: 'Yes, Delete',
  },
  refund: {
    badge: 'REFUND · ON-CHAIN',
    icon: <RotateCcw className="w-5 h-5" />,
    defaultConfirmLabel: 'Confirm Refund',
  },
  edit: {
    badge: 'CONFIRM CHANGES',
    icon: <Pencil className="w-5 h-5" />,
    defaultConfirmLabel: 'Save Changes',
  },
  archive: {
    badge: 'ARCHIVE / PAUSE',
    icon: <Archive className="w-5 h-5" />,
    defaultConfirmLabel: 'Yes, Continue',
  },
  transaction: {
    badge: 'VERIFIED TRANSACTION',
    icon: <ShieldCheck className="w-5 h-5" />,
    defaultConfirmLabel: 'Confirm & Stamp',
  },
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  actionType?: ConfirmActionType;
  badge?: string;
  details?: { label: string; value: string }[];
}> = ({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  actionType = 'delete',
  badge,
  details,
}) => {
  if (!open) return null;
  const meta = CONFIRM_ACTION_META[actionType] || {
    badge: 'CONFIRM ACTION',
    icon: <AlertTriangle className="w-5 h-5" />,
    defaultConfirmLabel: 'Confirm',
  };
  const resolvedBadge = badge || meta.badge;
  const resolvedConfirmLabel = confirmLabel || meta.defaultConfirmLabel;

  return createPortal(
    <div
      className="fixed inset-0 z-[1250] flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="larga-surface rounded-3xl w-full max-w-md p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-2 border-[var(--border-strong)] flex items-center justify-center shrink-0">
            {meta.icon}
          </div>
          <div className="min-w-0 flex-1">
            <span className="inline-block px-2 py-0.5 rounded-full text-[9px] font-mono-code font-bold uppercase tracking-wider bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)] mb-1.5">
              {resolvedBadge}
            </span>
            <h2 className="font-sketch text-2xl font-bold text-[var(--text-primary)] leading-tight">
              <span className="ink-highlight">{title}</span>
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed">
              {description}
            </p>
          </div>
        </div>

        {details && details.length > 0 && (
          <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-4 py-3 space-y-1.5 text-xs">
            {details.map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-3">
                <span className="text-[var(--text-muted)] shrink-0">{row.label}</span>
                <span className="font-semibold text-[var(--text-primary)] text-right truncate">
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={onClose}
            className="larga-btn-secondary px-4 py-2 rounded-full text-xs font-bold cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="larga-btn-primary px-5 py-2 rounded-full text-xs font-bold cursor-pointer"
          >
            {resolvedConfirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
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
