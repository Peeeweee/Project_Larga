import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  MapPin,
  Ticket as TicketIcon,
  Route,
  Users,
  ShieldCheck,
  ScanLine,
  LayoutDashboard,
  Map as MapIcon,
  BarChart3,
  Trophy,
  UserCircle2,
  Settings,
  Plus,
  ArrowRight,
  X,
} from 'lucide-react';
import { useLarga } from '../../context/LargaContext';
import { formatMoney, formatShortDate } from '../../utils/format';

interface SearchResultItem {
  id: string;
  group: 'Quick Actions' | 'Places' | 'Tickets' | 'Trips' | 'Friends' | 'Travel Chain';
  title: string;
  subtitle: string;
  badge?: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

export const CommandSearch: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const {
    state,
    setActivePage,
    focusDestinationOnMap,
    openLogTripModal,
  } = useLarga();

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const currency = state.settings.currency;

  const allItems = useMemo<SearchResultItem[]>(() => {
    const items: SearchResultItem[] = [
      {
        id: 'act-scan',
        group: 'Quick Actions',
        title: 'Scan a Ticket',
        subtitle: 'Upload or photograph a bus, ferry, train, or flight stub',
        badge: 'PAGE',
        icon: <ScanLine className="w-4 h-4" />,
        onSelect: () => setActivePage('scan'),
      },
      {
        id: 'act-log',
        group: 'Quick Actions',
        title: 'Log a New Trip',
        subtitle: 'Record a ride manually in My Trips',
        badge: 'ACTION',
        icon: <Plus className="w-4 h-4" />,
        onSelect: () => openLogTripModal(),
      },
      {
        id: 'act-home',
        group: 'Quick Actions',
        title: 'Home Dashboard',
        subtitle: 'Upcoming boarding passes, stamps & recent rides',
        badge: 'PAGE',
        icon: <LayoutDashboard className="w-4 h-4" />,
        onSelect: () => setActivePage('dashboard'),
      },
      {
        id: 'act-explore',
        group: 'Quick Actions',
        title: 'Explore Map & Discover',
        subtitle: 'Interactive world map, pinned places & wishlist',
        badge: 'PAGE',
        icon: <MapIcon className="w-4 h-4" />,
        onSelect: () => setActivePage('explore'),
      },
      {
        id: 'act-trips',
        group: 'Quick Actions',
        title: 'My Trips Logbook',
        subtitle: 'View, filter, edit, or repeat logged journeys',
        badge: 'PAGE',
        icon: <Route className="w-4 h-4" />,
        onSelect: () => setActivePage('journeys'),
      },
      {
        id: 'act-tickets',
        group: 'Quick Actions',
        title: 'Digital Tickets & Wallet',
        subtitle: 'QR boarding passes, booking, refunds & transfers',
        badge: 'PAGE',
        icon: <TicketIcon className="w-4 h-4" />,
        onSelect: () => setActivePage('tickets'),
      },
      {
        id: 'act-spending',
        group: 'Quick Actions',
        title: 'Spending Analytics',
        subtitle: 'Monthly budget, fare trends & CSV export',
        badge: 'PAGE',
        icon: <BarChart3 className="w-4 h-4" />,
        onSelect: () => setActivePage('analytics'),
      },
      {
        id: 'act-friends',
        group: 'Quick Actions',
        title: 'Friends & Shared Trips',
        subtitle: 'Compare visited places and plan squad rides',
        badge: 'PAGE',
        icon: <Users className="w-4 h-4" />,
        onSelect: () => setActivePage('friends'),
      },
      {
        id: 'act-badges',
        group: 'Quick Actions',
        title: 'Badges & Challenges',
        subtitle: 'Verified travel certificates & leaderboard',
        badge: 'PAGE',
        icon: <Trophy className="w-4 h-4" />,
        onSelect: () => setActivePage('challenges'),
      },
      {
        id: 'act-passport',
        group: 'Quick Actions',
        title: 'Travel Passport & SHA-256 Chain',
        subtitle: 'Verify chain integrity, Polygon wallet & proofs',
        badge: 'PAGE',
        icon: <UserCircle2 className="w-4 h-4" />,
        onSelect: () => setActivePage('profile'),
      },
      {
        id: 'act-settings',
        group: 'Quick Actions',
        title: 'Settings & Backup',
        subtitle: 'Account security, theme, currency & JSON backup',
        badge: 'PAGE',
        icon: <Settings className="w-4 h-4" />,
        onSelect: () => setActivePage('settings'),
      },
    ];

    for (const d of state.destinations) {
      items.push({
        id: `dest-${d.id}`,
        group: 'Places',
        title: d.name,
        subtitle: `${d.province}, ${d.country} · ${d.category}`,
        badge: d.visited ? 'VISITED' : d.savedFromExplore ? 'PINNED' : 'PLACE',
        icon: <MapPin className="w-4 h-4" />,
        onSelect: () => focusDestinationOnMap(d.id),
      });
    }

    for (const t of state.tickets) {
      items.push({
        id: `tkt-${t.id}`,
        group: 'Tickets',
        title: `${t.ticketCode} · ${t.originName} → ${t.destinationName}`,
        subtitle: `${t.operator} · ${formatShortDate(t.departureDate)} · ${formatMoney(t.totalFarePhp, currency)}`,
        badge: t.status.toUpperCase(),
        icon: <TicketIcon className="w-4 h-4" />,
        onSelect: () => setActivePage('tickets'),
      });
    }

    for (const j of state.journeys) {
      items.push({
        id: `jrn-${j.id}`,
        group: 'Trips',
        title: `${j.originName} → ${j.destinationName}`,
        subtitle: `${j.operator} · ${formatShortDate(j.date)} · ${formatMoney(j.farePhp, currency)}`,
        badge: j.mode.toUpperCase(),
        icon: <Route className="w-4 h-4" />,
        onSelect: () => setActivePage('journeys'),
      });
    }

    for (const f of state.friends) {
      items.push({
        id: `fr-${f.id}`,
        group: 'Friends',
        title: f.name,
        subtitle: `${f.username} · ${f.location}`,
        badge: f.status === 'friend' ? 'FRIEND' : 'PENDING',
        icon: <Users className="w-4 h-4" />,
        onSelect: () => setActivePage('friends'),
      });
    }

    for (const b of state.ledgerBlocks || []) {
      items.push({
        id: `blk-${b.index}`,
        group: 'Travel Chain',
        title: `Block #${b.index} · ${b.summary}`,
        subtitle: `${b.eventType} · ${b.blockHash.slice(0, 26)}...`,
        badge: 'SHA-256',
        icon: <ShieldCheck className="w-4 h-4" />,
        onSelect: () => setActivePage('profile'),
      });
    }

    return items;
  }, [
    state.destinations,
    state.tickets,
    state.journeys,
    state.friends,
    state.ledgerBlocks,
    currency,
    setActivePage,
    focusDestinationOnMap,
    openLogTripModal,
  ]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return allItems.slice(0, 10);
    }
    return allItems
      .filter((item) =>
        `${item.title} ${item.subtitle} ${item.group} ${item.badge || ''}`
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 18);
  }, [allItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => (results.length ? (i + 1) % results.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) =>
          results.length ? (i - 1 + results.length) % results.length : 0
        );
      } else if (e.key === 'Enter' && results[activeIndex]) {
        e.preventDefault();
        results[activeIndex].onSelect();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, results, activeIndex, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[1260] flex items-start justify-center pt-[10vh] p-4 bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="larga-surface rounded-3xl w-full max-w-xl overflow-hidden flex flex-col max-h-[75vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Header */}
        <div className="px-4 py-3.5 border-b-[1.5px] border-[var(--border-hairline)] flex items-center gap-3">
          <Search className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search places, tickets, trips, friends, SHA-256 blocks..."
            className="flex-1 bg-transparent text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command search"
            className="p-1.5 rounded-full border border-[var(--border-hairline)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Results List */}
        <div className="overflow-y-auto p-2 space-y-1 flex-1">
          {results.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--text-muted)]">
              No matching places, tickets, trips, or blocks for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            results.map((item, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    item.onSelect();
                    onClose();
                  }}
                  className={`w-full px-3 py-2.5 rounded-2xl text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)]'
                      : 'hover:bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-[var(--pill-active-fg)]/15 text-[var(--pill-active-fg)]'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-hairline)]'
                      }`}
                    >
                      {item.icon}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{item.title}</div>
                      <div
                        className={`text-[11px] truncate ${
                          active ? 'opacity-75' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.badge && (
                      <span
                        className={`text-[9px] font-mono-code font-bold uppercase px-2 py-0.5 rounded-full ${
                          active
                            ? 'bg-[var(--pill-active-fg)]/15 text-[var(--pill-active-fg)]'
                            : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-hairline)]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                    <ArrowRight className="w-3.5 h-3.5 opacity-60" />
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Keyboard Shortcut Footer */}
        <div className="px-4 py-2.5 border-t border-[var(--border-hairline)] bg-[var(--bg-elevated)] flex items-center justify-between text-[10px] font-mono-code text-[var(--text-muted)]">
          <span>↑↓ Navigate · Enter Open · Esc Close</span>
          <span>Larga Global Search</span>
        </div>
      </div>
    </div>
  );
};
