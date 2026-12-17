import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  MapPin,
  Ticket as TicketIcon,
  CheckCircle2,
  Calendar,
  Route,
  Eye,
  ArrowLeftRight,
  ScanLine,
  ArrowRight,
  X,
  Copy,
  Camera,
  Loader2,
  Receipt,
  Download,
  Image as ImageIcon,
  Layers,
} from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import type { ExpenseSource, Journey, JourneyStatus, TransportMode } from '../types/larga';
import {
  ConfirmDialog,
  EmptyState,
  LargaSelect,
  Modal,
  ModeIcon,
  PillToggle,
  ToggleSwitch,
} from '../components/ui/Primitives';
import {
  ALL_TRANSPORT_MODES,
  formatDistance,
  formatMoney,
  formatShortDate,
  todayIso,
  TRANSPORT_MODE_META,
} from '../utils/format';
import { getCarriersForOrigin } from '../data/carriers';
import { scanTicketImageLocally } from '../utils/ocrScanner';
import { compressAvatarFile } from '../utils/accounts';
import { getTranslations } from '../i18n/translations';
import { checkLtfrbFare, openReimbursementPdfReport } from '../utils/commuterTools';

interface JourneyFormState {
  originId: string;
  destinationId: string;
  mode: TransportMode;
  operator: string;
  farePhp: string;
  distanceKm: string;
  date: string;
  time: string;
  status: JourneyStatus;
  expenseSource: ExpenseSource;
  linkedTicketId: string;
  notes: string;
  tripGroup: string;
  discountApplied: boolean;
  photoLabel: string;
  photoUrl?: string;
  receiptUrl?: string;
  visitConfirmed: boolean;
}

const DEFAULT_FORM: JourneyFormState = {
  originId: 'davao-city',
  destinationId: 'tagum-city',
  mode: 'bus',
  operator: 'Bachelor Express',
  farePhp: '140',
  distanceKm: '55',
  date: todayIso(),
  time: '08:30',
  status: 'completed',
  expenseSource: 'manual',
  linkedTicketId: '',
  notes: '',
  tripGroup: '',
  discountApplied: false,
  photoLabel: '',
  photoUrl: undefined,
  receiptUrl: undefined,
  visitConfirmed: true,
};

function formatMonthHeading(ym: string): string {
  const [y, m] = ym.split('-');
  const d = new Date(Number(y), Number(m) - 1, 1);
  if (Number.isNaN(d.getTime())) return ym;
  return d.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' });
}

export const JourneysPage: React.FC = () => {
  const {
    state,
    addJourney,
    updateJourney,
    deleteJourney,
    duplicateJourney,
    focusDestinationOnMap,
    setActivePage,
    pendingOpenLogTrip,
    clearPendingOpenLogTrip,
    pushToast,
  } = useLarga();

  const receiptScanRef = useRef<HTMLInputElement | null>(null);
  const receiptAttachRef = useRef<HTMLInputElement | null>(null);
  const [scanningReceipt, setScanningReceipt] = useState(false);

  const handleScanReceiptInModal = async (file: File) => {
    setScanningReceipt(true);
    try {
      const [thumb, res] = await Promise.all([
        compressAvatarFile(file),
        scanTicketImageLocally(file, state.destinations),
      ]);
      if (res.isTicket) {
        const d = res.draft;
        setForm((f) => ({
          ...f,
          originId: d.originId || f.originId,
          destinationId: d.destinationId || f.destinationId,
          mode: d.mode || f.mode,
          operator: d.operator || f.operator,
          farePhp: d.farePhp ? String(d.farePhp) : f.farePhp,
          distanceKm: d.distanceKm ? String(d.distanceKm) : f.distanceKm,
          date: d.date || f.date,
          time: d.time || f.time,
          receiptUrl: thumb,
        }));
        pushToast({
          title: 'Receipt scanned & auto-filled',
          description: `${d.operator} · ₱${d.farePhp} extracted and photo attached.`,
          variant: 'success',
        });
      } else {
        setForm((f) => ({ ...f, receiptUrl: thumb }));
        pushToast({
          title: 'Receipt photo attached',
          description: 'Could not auto-read all fields — you can fill in the fare manually.',
          variant: 'info',
        });
      }
    } catch {
      pushToast({
        title: 'Could not process receipt image',
        variant: 'warning',
      });
    } finally {
      setScanningReceipt(false);
    }
  };

  const handleAttachReceiptPhoto = async (file: File) => {
    try {
      const thumb = await compressAvatarFile(file);
      setForm((f) => ({ ...f, receiptUrl: thumb }));
      pushToast({ title: 'Receipt photo attached', variant: 'success' });
    } catch {
      pushToast({ title: 'Could not read receipt photo', variant: 'warning' });
    }
  };

  const [viewMode, setViewMode] = useState<'logbook' | 'table'>('logbook');
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState<'all' | TransportMode>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<JourneyFormState>(DEFAULT_FORM);
  const [detailJourney, setDetailJourney] = useState<Journey | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; caption: string } | null>(null);
  const memoryPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmDeleteJourney, setConfirmDeleteJourney] = useState<Journey | null>(null);
  const [pendingEditPayload, setPendingEditPayload] = useState<{
    id: string;
    payload: Omit<Journey, 'id'>;
  } | null>(null);

  useEffect(() => {
    if (pendingOpenLogTrip) {
      setEditingId(null);
      setForm(DEFAULT_FORM);
      setFormOpen(true);
      clearPendingOpenLogTrip();
    }
  }, [pendingOpenLogTrip, clearPendingOpenLogTrip]);

  const filteredJourneys = useMemo(() => {
    return [...state.journeys]
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))
      .filter((j) => {
        if (modeFilter !== 'all' && j.mode !== modeFilter) return false;
        if (dateFrom && j.date < dateFrom) return false;
        if (dateTo && j.date > dateTo) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          const hay = `${j.originName} ${j.destinationName} ${j.operator} ${j.notes} ${j.tripGroup || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [state.journeys, modeFilter, dateFrom, dateTo, search]);

  // Group journeys by YYYY-MM for the editorial Travel Logbook view
  const groupedByMonth = useMemo(() => {
    const groups: Record<
      string,
      { monthKey: string; label: string; trips: Journey[]; totalFare: number; totalKm: number }
    > = {};
    for (const j of filteredJourneys) {
      const key = j.date.slice(0, 7) || 'Other';
      if (!groups[key]) {
        groups[key] = {
          monthKey: key,
          label: formatMonthHeading(key),
          trips: [],
          totalFare: 0,
          totalKm: 0,
        };
      }
      groups[key].trips.push(j);
      groups[key].totalFare += j.farePhp;
      groups[key].totalKm += j.distanceKm;
    }
    return Object.values(groups).sort((a, b) => b.monthKey.localeCompare(a.monthKey));
  }, [filteredJourneys]);

  const filteredStats = useMemo(() => {
    const totalFare = filteredJourneys.reduce((acc, j) => acc + j.farePhp, 0);
    const totalKm = filteredJourneys.reduce((acc, j) => acc + j.distanceKm, 0);
    const modeCounts: Record<string, number> = {};
    for (const j of filteredJourneys) {
      modeCounts[j.mode] = (modeCounts[j.mode] || 0) + 1;
    }
    const topMode = (Object.entries(modeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ||
      'bus') as TransportMode;
    return {
      count: filteredJourneys.length,
      totalFare,
      totalKm,
      avgFare: filteredJourneys.length ? totalFare / filteredJourneys.length : 0,
      topMode,
    };
  }, [filteredJourneys]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(DEFAULT_FORM);
    setFormOpen(true);
  };

  const openEditModal = (j: Journey) => {
    setEditingId(j.id);
    setForm({
      originId: j.originId,
      destinationId: j.destinationId,
      mode: j.mode,
      operator: j.operator,
      farePhp: String(j.farePhp),
      distanceKm: String(j.distanceKm),
      date: j.date,
      time: j.time,
      status: j.status,
      expenseSource: j.expenseSource,
      linkedTicketId: j.linkedTicketId || '',
      notes: j.notes,
      tripGroup: j.tripGroup || '',
      discountApplied: Boolean(j.discountApplied),
      photoLabel: j.photoLabel || '',
      photoUrl: j.photoUrl,
      receiptUrl: j.receiptUrl,
      visitConfirmed: j.visitConfirmed,
    });
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const origin = state.destinations.find((d) => d.id === form.originId);
    const dest = state.destinations.find((d) => d.id === form.destinationId);
    if (!origin || !dest) return;

    const numericFare = Math.max(0, Number(form.farePhp) || 0);
    const discountSavedPhp = form.discountApplied ? Math.round(numericFare * 0.25) : 0;

    const payload = {
      originId: origin.id,
      originName: origin.name,
      destinationId: dest.id,
      destinationName: dest.name,
      mode: form.mode,
      operator: form.operator.trim() || 'Local Transit Operator',
      farePhp: numericFare,
      distanceKm: Math.max(0, Number(form.distanceKm) || 0),
      date: form.date,
      time: form.time,
      status: form.status,
      expenseSource: form.linkedTicketId ? ('ticket' as const) : form.expenseSource,
      linkedTicketId: form.linkedTicketId || undefined,
      notes: form.notes.trim(),
      tripGroup: form.tripGroup.trim() || undefined,
      discountApplied: form.discountApplied,
      discountSavedPhp: discountSavedPhp || undefined,
      photoLabel: form.photoLabel.trim() || undefined,
      photoUrl: form.photoUrl,
      receiptUrl: form.receiptUrl,
      visitConfirmed: form.visitConfirmed,
    };

    if (editingId) {
      setPendingEditPayload({ id: editingId, payload });
      return;
    }
    addJourney(payload);
    setFormOpen(false);
  };

  const existingTripGroups = useMemo(() => {
    const set = new Set<string>();
    for (const j of state.journeys) {
      if (j.tripGroup?.trim()) set.add(j.tripGroup.trim());
    }
    return Array.from(set).sort();
  }, [state.journeys]);

  const handleAttachMemoryPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressAvatarFile(file);
      setForm((f) => ({
        ...f,
        photoUrl: compressed,
        photoLabel: f.photoLabel || file.name.replace(/\.[^.]+$/, ''),
      }));
    } catch {
      pushToast({
        title: 'Could not attach photo',
        description: 'Please pick a JPG, PNG, or WebP image.',
        variant: 'warning',
      });
    }
  };

  const currency = state.settings.currency;
  const t = getTranslations(state.settings.language);
  const hasFilters = Boolean(search || modeFilter !== 'all' || dateFrom || dateTo);

  const handleExportTripsCsv = () => {
    const escapeCsv = (val: string | number | boolean | undefined) => {
      const str = String(val ?? '');
      return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    };
    const headers = [
      'Date',
      'Time',
      'Origin',
      'Destination',
      'Mode',
      'Operator',
      'DistanceKm',
      'FarePHP',
      'Status',
      'VisitConfirmed',
      'Source',
      'Notes',
    ];
    const rows = filteredJourneys.map((j) =>
      [
        j.date,
        j.time,
        j.originName,
        j.destinationName,
        j.mode,
        j.operator,
        j.distanceKm,
        j.farePhp,
        j.status,
        j.visitConfirmed ? 'Yes' : 'No',
        j.expenseSource,
        j.notes,
      ]
        .map(escapeCsv)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `larga-trips-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({
      title: 'Trip logbook exported (CSV)',
      description: `${filteredJourneys.length} ${filteredJourneys.length === 1 ? 'trip' : 'trips'} downloaded.`,
      variant: 'success',
    });
  };
  const selectedOriginDest = state.destinations.find((d) => d.id === form.originId) || null;
  const matchedCarriers = useMemo(
    () => getCarriersForOrigin(form.mode, selectedOriginDest),
    [form.mode, selectedOriginDest]
  );

  return (
    <div className="space-y-6">
      {/* 1. Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-sketch text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-tight">
            <span className="ink-highlight">{t.pages.journeysTitle}</span>
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {t.pages.journeysSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <PillToggle
            size="sm"
            value={viewMode}
            onChange={setViewMode}
            options={[
              { value: 'logbook', label: 'Logbook' },
              { value: 'table', label: 'Table' },
            ]}
          />
          <button
            type="button"
            onClick={() => {
              const blocks = state.ledgerBlocks || [];
              openReimbursementPdfReport({
                travelerName: state.profile.name,
                username: state.profile.username,
                passportId: state.profile.passportId,
                journeys: filteredJourneys,
                currency,
                chainHeadHash: blocks.length > 0 ? blocks[blocks.length - 1].blockHash : undefined,
                dateRangeLabel:
                  dateFrom || dateTo ? `${dateFrom || 'Start'} to ${dateTo || 'Present'}` : 'Filtered Trips',
              });
            }}
            disabled={filteredJourneys.length === 0}
            className="larga-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Receipt className="w-3.5 h-3.5" />
            PDF Report
          </button>
          <button
            type="button"
            onClick={handleExportTripsCsv}
            disabled={filteredJourneys.length === 0}
            className="larga-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => setActivePage('scan')}
            className="larga-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ScanLine className="w-3.5 h-3.5" />
            Scan Ticket
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="larga-btn-primary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Log Trip
          </button>
        </div>
      </div>

      {/* 2. Live Filtered Summary Strip */}
      <div className="larga-surface rounded-3xl p-4 sm:p-5 grid grid-cols-2 lg:grid-cols-4 gap-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-hairline)]">
        <div className="pt-1 lg:pt-0 lg:pr-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Trips Shown
          </div>
          <div className="font-mono-code text-2xl font-bold text-[var(--text-primary)] mt-0.5">
            {filteredStats.count}
          </div>
          <div className="text-xs text-[var(--text-secondary)]">
            {groupedByMonth.length} {groupedByMonth.length === 1 ? 'month' : 'months'} recorded
          </div>
        </div>
        <div className="pt-3 lg:pt-0 lg:px-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Total Fares
          </div>
          <div className="font-mono-code text-2xl font-bold text-[var(--text-primary)] mt-0.5">
            {formatMoney(filteredStats.totalFare, currency)}
          </div>
          <div className="text-xs text-[var(--text-secondary)]">
            Avg {formatMoney(filteredStats.avgFare, currency)} / ride
          </div>
        </div>
        <div className="pt-3 lg:pt-0 lg:px-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Distance
          </div>
          <div className="font-mono-code text-2xl font-bold text-[var(--text-primary)] mt-0.5">
            {formatDistance(filteredStats.totalKm)}
          </div>
          <div className="text-xs text-[var(--text-secondary)]">
            Across filtered rides
          </div>
        </div>
        <div className="pt-3 lg:pt-0 lg:pl-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Most Used
          </div>
          <div className="text-2xl font-bold text-[var(--text-primary)] mt-0.5 inline-flex items-center gap-2">
            <ModeIcon mode={filteredStats.topMode} className="w-5 h-5" />
            {TRANSPORT_MODE_META[filteredStats.topMode].label}
          </div>
          <div className="text-xs text-[var(--text-secondary)]">
            Primary mode in view
          </div>
        </div>
      </div>

      {/* 3. Mode Filter Pills + Search & Date Bar */}
      <div className="space-y-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setModeFilter('all')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold border-[1.5px] transition-colors cursor-pointer ${
              modeFilter === 'all'
                ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[var(--border-strong)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
            }`}
          >
            All Modes
          </button>
          {ALL_TRANSPORT_MODES.map((m) => {
            const active = modeFilter === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => setModeFilter(m)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border-[1.5px] inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[var(--border-strong)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                <ModeIcon mode={m} className="w-3.5 h-3.5" />
                {TRANSPORT_MODE_META[m].shortLabel}
              </button>
            );
          })}
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setModeFilter('all');
                setDateFrom('');
                setDateTo('');
              }}
              className="px-3 py-1.5 rounded-full text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3 h-3" /> Clear
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <div className="relative md:col-span-6">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search destination, origin, carrier, or notes..."
              className="larga-input w-full pl-10 pr-3 py-2.5 rounded-xl text-xs font-semibold"
            />
          </div>
          <div className="md:col-span-3">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="larga-input w-full px-3 py-2.5 rounded-xl font-mono-code text-xs"
              aria-label="Start date"
            />
          </div>
          <div className="md:col-span-3">
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="larga-input w-full px-3 py-2.5 rounded-xl font-mono-code text-xs"
              aria-label="End date"
            />
          </div>
        </div>
      </div>

      {/* 4. Results: Month-Grouped 2-Column Editorial Logbook OR Monochrome Table */}
      {filteredJourneys.length === 0 ? (
        <EmptyState
          icon={<Route className="w-5 h-5" />}
          title="No matching trips found"
          description="Try clearing your filters, or log a new trip manually or by scanning a ticket."
          action={
            <button
              type="button"
              onClick={openAddModal}
              className="larga-btn-primary px-4 py-2 rounded-full text-xs font-bold cursor-pointer"
            >
              Log New Trip
            </button>
          }
        />
      ) : viewMode === 'logbook' ? (
        <div className="space-y-7">
          {groupedByMonth.map((group) => (
            <section key={group.monthKey} className="space-y-3">
              {/* Month Divider Heading */}
              <div className="flex items-center justify-between gap-3 pb-2 border-b border-[var(--border-hairline)]">
                <div className="flex items-center gap-2.5">
                  <h2 className="font-sketch text-2xl font-bold text-[var(--text-primary)]">
                    {group.label}
                  </h2>
                  <span className="font-mono-code text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                    {group.trips.length} {group.trips.length === 1 ? 'trip' : 'trips'}
                  </span>
                </div>
                <div className="font-mono-code text-xs font-bold text-[var(--text-secondary)]">
                  {formatDistance(group.totalKm)} · {formatMoney(group.totalFare, currency)}
                </div>
              </div>

              {/* 2-Column Editorial Trip Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                {group.trips.map((j) => (
                  <div
                    key={j.id}
                    className="larga-surface rounded-3xl p-4 sm:p-5 flex flex-col justify-between gap-3.5"
                  >
                    <div className="space-y-2.5">
                      {/* Card Top Row */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <span className="w-10 h-10 rounded-2xl bg-[var(--bg-elevated)] border-[1.5px] border-[var(--border-strong)] flex items-center justify-center shrink-0">
                            <ModeIcon mode={j.mode} className="w-4 h-4 text-[var(--text-primary)]" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5 flex-wrap">
                              <span>{j.originName}</span>
                              <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                              <span>{j.destinationName}</span>
                            </div>
                            <div className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                              {j.operator}
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="font-mono-code text-base font-bold text-[var(--text-primary)]">
                            {formatMoney(j.farePhp, currency)}
                          </div>
                          <div className="font-mono-code text-[11px] text-[var(--text-muted)]">
                            {formatDistance(j.distanceKm)}
                          </div>
                        </div>
                      </div>

                      {/* Meta Chips */}
                      <div className="flex items-center gap-2 flex-wrap text-[11px]">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)] font-semibold">
                          <Calendar className="w-3 h-3" /> {formatShortDate(j.date)} · {j.time}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)] font-bold uppercase text-[10px]">
                          {j.status}
                        </span>
                        {j.linkedTicketId && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] font-bold text-[10px]">
                            <TicketIcon className="w-2.5 h-2.5" /> Ticket Stamp
                          </span>
                        )}
                        {j.tripGroup && (
                          <button
                            type="button"
                            onClick={() => setSearch(j.tripGroup || '')}
                            title="Filter by this trip group"
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-primary)] font-bold text-[10px] hover:bg-[var(--bg-elevated)] cursor-pointer"
                          >
                            <Layers className="w-2.5 h-2.5" /> {j.tripGroup}
                          </button>
                        )}
                        {j.photoUrl && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)] font-semibold text-[10px]">
                            <ImageIcon className="w-2.5 h-2.5" /> Photo
                          </span>
                        )}
                        {!j.visitConfirmed && (
                          <button
                            type="button"
                            onClick={() => updateJourney(j.id, { visitConfirmed: true })}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] font-bold text-[10px] hover:bg-[var(--bg-elevated)] cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Confirm Visit
                          </button>
                        )}
                      </div>

                      {j.notes && (
                        <p className="text-xs text-[var(--text-muted)] line-clamp-2 leading-relaxed">
                          {j.notes}
                        </p>
                      )}
                    </div>

                    {/* Clean Action Footer */}
                    <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[var(--text-muted)] capitalize">
                        {j.expenseSource === 'ticket' ? 'Linked ticket fare' : `${j.expenseSource} entry`}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setDetailJourney(j)}
                          className="p-1.5 rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
                          title="Trip details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => focusDestinationOnMap(j.destinationId)}
                          className="p-1.5 rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
                          title="Show on Explore Map"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateJourney(j.id)}
                          className="p-1.5 rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
                          title="Repeat ride today"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(j)}
                          className="p-1.5 rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
                          title="Edit trip"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteJourney(j)}
                          className="p-1.5 rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
                          title="Delete trip"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="larga-surface rounded-3xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b-[1.5px] border-[var(--border-hairline)] text-[var(--text-secondary)] uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Route</th>
                <th className="py-3.5 px-4">Mode</th>
                <th className="py-3.5 px-4">Carrier</th>
                <th className="py-3.5 px-4 text-right">Distance</th>
                <th className="py-3.5 px-4 text-right">Fare</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {filteredJourneys.map((j) => (
                <tr key={j.id} className="hover:bg-[var(--bg-elevated)]/60">
                  <td className="py-3 px-4 whitespace-nowrap font-mono-code text-[var(--text-secondary)]">
                    {formatShortDate(j.date)}
                  </td>
                  <td className="py-3 px-4 font-bold text-[var(--text-primary)]">
                    {j.originName} → {j.destinationName}
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] font-semibold">
                      <ModeIcon mode={j.mode} className="w-3 h-3" />
                      {TRANSPORT_MODE_META[j.mode].shortLabel}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-[var(--text-secondary)]">{j.operator}</td>
                  <td className="py-3 px-4 text-right font-mono-code">
                    {formatDistance(j.distanceKm)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-code font-bold">
                    {formatMoney(j.farePhp, currency)}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(j)}
                      className="font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteJourney(j)}
                      className="font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Journey Modal — Branded Larga! Ink-Sketch Design */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Edit Trip' : 'Log a New Trip'}
        subtitle="Automatically updates your Home, Explore Map, Spending, and Badges."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5 text-xs">
          {/* Seamless Receipt Scan & Photo Attach Bar (Zero Redundancy) */}
          <input
            ref={receiptScanRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleScanReceiptInModal(file);
              e.target.value = '';
            }}
          />
          <input
            ref={receiptAttachRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleAttachReceiptPhoto(file);
              e.target.value = '';
            }}
          />

          <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              {form.receiptUrl ? (
                <img
                  src={form.receiptUrl}
                  alt="Attached receipt"
                  className="w-10 h-10 rounded-xl object-cover border border-[var(--border-strong)] shrink-0"
                />
              ) : (
                <div className="w-9 h-9 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] flex items-center justify-center shrink-0">
                  <Receipt className="w-4 h-4 text-[var(--text-primary)]" />
                </div>
              )}
              <div className="min-w-0">
                <div className="font-bold text-[var(--text-primary)]">
                  {form.receiptUrl ? 'Receipt photo attached' : 'Have a paper receipt or stub?'}
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  Scan to auto-fill fare &amp; operator, or attach a receipt photo as proof.
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
              <button
                type="button"
                disabled={scanningReceipt}
                onClick={() => receiptScanRef.current?.click()}
                className="larga-btn-primary px-3 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {scanningReceipt ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ScanLine className="w-3.5 h-3.5" />
                )}
                {scanningReceipt ? 'Scanning...' : 'Scan & Auto-Fill'}
              </button>
              <button
                type="button"
                onClick={() => receiptAttachRef.current?.click()}
                className="larga-btn-secondary px-3 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                {form.receiptUrl ? 'Replace' : 'Attach Photo'}
              </button>
              {form.receiptUrl && (
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, receiptUrl: undefined }))}
                  title="Remove receipt photo"
                  className="p-1.5 rounded-full border border-[var(--border-hairline)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Branded Route Card with Swap Button */}
          <div className="larga-elevated rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Route
              </span>
              <button
                type="button"
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    originId: f.destinationId,
                    destinationId: f.originId,
                  }))
                }
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--text-primary)] hover:underline cursor-pointer"
              >
                <ArrowLeftRight className="w-3 h-3" />
                Swap cities
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                  From
                </label>
                <LargaSelect
                  searchable
                  value={form.originId}
                  onChange={(val) =>
                    setForm((f) => {
                      const nextOrigin = state.destinations.find((d) => d.id === val) || null;
                      const nextCarriers = getCarriersForOrigin(f.mode, nextOrigin);
                      return {
                        ...f,
                        originId: val,
                        operator: nextCarriers[0]?.name || f.operator,
                      };
                    })
                  }
                  options={state.destinations.map((d) => ({
                    value: d.id,
                    label: d.name,
                    sublabel: `${d.province}, ${d.country}`,
                    badge: d.visited ? 'Visited' : undefined,
                    icon: <MapPin className="w-3.5 h-3.5" />,
                  }))}
                />
              </div>

              <div>
                <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                  To
                </label>
                <LargaSelect
                  searchable
                  value={form.destinationId}
                  onChange={(val) => setForm((f) => ({ ...f, destinationId: val }))}
                  options={state.destinations.map((d) => ({
                    value: d.id,
                    label: d.name,
                    sublabel: `${d.province}, ${d.country}`,
                    badge: d.visited ? 'Visited' : undefined,
                    icon: <MapPin className="w-3.5 h-3.5" />,
                  }))}
                />
              </div>
            </div>
          </div>

          {/* Visual Transport Mode Selector Pills */}
          <div>
            <label className="block font-bold text-[var(--text-secondary)] mb-2">
              How did you travel?
            </label>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {ALL_TRANSPORT_MODES.map((m) => {
                const active = form.mode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() =>
                      setForm((f) => {
                        const nextList = getCarriersForOrigin(m, selectedOriginDest);
                        return {
                          ...f,
                          mode: m,
                          operator: nextList[0]?.name || f.operator,
                        };
                      })
                    }
                    className={`py-2.5 px-2 rounded-2xl border-[1.5px] flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                      active
                        ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[var(--border-strong)] shadow-[1.5px_2px_0px_var(--border-hairline)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <ModeIcon mode={m} className="w-4 h-4" />
                    <span className="text-[11px] font-bold">
                      {TRANSPORT_MODE_META[m].shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Operator + Fare + Distance */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-6 space-y-2">
              <label className="block font-bold text-[var(--text-secondary)]">
                Operator / Carrier ({TRANSPORT_MODE_META[form.mode].shortLabel}
                {selectedOriginDest ? ` · ${selectedOriginDest.islandGroup || selectedOriginDest.country}` : ''})
              </label>
              <LargaSelect
                searchable
                value={
                  matchedCarriers.some((c) => c.name === form.operator)
                    ? form.operator
                    : '__custom__'
                }
                onChange={(val) => {
                  if (val === '__custom__') {
                    setForm((f) => ({ ...f, operator: '' }));
                  } else {
                    setForm((f) => ({ ...f, operator: val }));
                  }
                }}
                options={[
                  ...matchedCarriers.map((c) => ({
                    value: c.name,
                    label: c.name,
                    badge: c.badge,
                    icon: <ModeIcon mode={form.mode} className="w-3.5 h-3.5" />,
                  })),
                  {
                    value: '__custom__',
                    label: 'Custom Operator / Carrier...',
                    sublabel: 'Type your own carrier name below',
                  },
                ]}
              />
              {!matchedCarriers.some((c) => c.name === form.operator) && (
                <input
                  type="text"
                  value={form.operator}
                  onChange={(e) => setForm((f) => ({ ...f, operator: e.target.value }))}
                  placeholder="Type custom operator or carrier name..."
                  className="larga-input w-full px-3 py-2 rounded-xl text-xs font-semibold"
                  required
                />
              )}
            </div>
            <div className="sm:col-span-3">
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                Fare (₱)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={form.farePhp}
                onChange={(e) => setForm((f) => ({ ...f, farePhp: e.target.value }))}
                className="larga-input w-full px-3 py-2.5 rounded-xl font-mono-code font-bold text-xs"
                required
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                Distance (km)
              </label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={form.distanceKm}
                onChange={(e) => setForm((f) => ({ ...f, distanceKm: e.target.value }))}
                className="larga-input w-full px-3 py-2.5 rounded-xl font-mono-code font-bold text-xs"
                required
              />
            </div>
          </div>

          {/* Spacious Date & Time Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                Travel Date
              </label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                className="larga-input w-full px-3 py-2.5 rounded-xl font-mono-code text-xs"
                required
              />
            </div>
            <div>
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                Departure Time
              </label>
              <input
                type="time"
                value={form.time}
                onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
                className="larga-input w-full px-3 py-2.5 rounded-xl font-mono-code text-xs"
                required
              />
            </div>
          </div>

          {/* Branded Ticket Link Dropdown + Status Pill Toggle */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <div>
              <label className="block font-bold text-[var(--text-secondary)] mb-1">
                Already paid in Tickets? (Optional)
              </label>
              <LargaSelect
                value={form.linkedTicketId}
                onChange={(val) => setForm((f) => ({ ...f, linkedTicketId: val }))}
                options={[
                  {
                    value: '',
                    label: 'No — New Standalone Ride',
                    sublabel: 'Counts as a brand-new trip & fare',
                    icon: <TicketIcon className="w-3.5 h-3.5" />,
                  },
                  ...state.tickets.map((t) => ({
                    value: t.id,
                    label: `${t.originName} → ${t.destinationName}`,
                    sublabel: t.operator,
                    badge: t.ticketCode,
                    icon: <ModeIcon mode={t.mode} className="w-3.5 h-3.5" />,
                  })),
                ]}
              />
              <p className="text-[10px] text-[var(--text-muted)] mt-1 leading-snug">
                Every ride counts as a new transaction. Only pick a ticket if you already paid/scanned this exact ride in Tickets so spending isn&apos;t double-counted.
              </p>
            </div>

            <div>
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                Trip Status
              </label>
              <PillToggle
                size="sm"
                value={form.status}
                onChange={(val) => setForm((f) => ({ ...f, status: val as JourneyStatus }))}
                options={[
                  { value: 'completed', label: 'Completed' },
                  { value: 'ongoing', label: 'Ongoing' },
                  { value: 'planned', label: 'Planned' },
                ]}
              />
            </div>
          </div>

          {/* "Tama ba singil?" LTFRB Fare Checker (#18) + 20% Statutory Discount (#19) */}
          {(() => {
            const hasDiscountProfile = (state.settings.discountTier || 'none') !== 'none';
            const check = checkLtfrbFare(
              form.mode,
              Number(form.distanceKm) || 1,
              Number(form.farePhp) || 0,
              form.discountApplied || hasDiscountProfile
            );
            return (
              <div className="larga-elevated rounded-2xl p-3.5 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-[var(--text-primary)]">
                      Tama ba singil? · {check.verdict}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                      {check.guideNote}
                    </div>
                  </div>
                  <span className="text-[10px] font-mono-code font-bold uppercase px-2 py-0.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] shrink-0">
                    {check.status === 'high' ? 'Check Fare' : check.status === 'na' ? 'Tariff' : 'LTFRB OK'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--border-hairline)]">
                  <div>
                    <div className="font-bold text-[var(--text-primary)]">
                      20% Student / Senior / PWD Discount Applied
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {hasDiscountProfile
                        ? `Eligible (${state.settings.discountTier?.toUpperCase()}) · Remember to show your ID!`
                        : 'Toggle on if your 20% statutory fare discount was honored.'}
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={form.discountApplied}
                    onChange={(v) => setForm((f) => ({ ...f, discountApplied: v }))}
                    label="20% discount applied"
                  />
                </div>
              </div>
            );
          })()}

          {/* Multi-Leg Trip Group + Photo Memory */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                Trip Group / Itinerary (Optional)
              </label>
              <input
                type="text"
                list="larga-trip-groups"
                value={form.tripGroup}
                onChange={(e) => setForm((f) => ({ ...f, tripGroup: e.target.value }))}
                placeholder="e.g. Bohol Weekend 2026"
                className="larga-input w-full px-3 py-2.5 rounded-xl text-xs"
              />
              <datalist id="larga-trip-groups">
                {existingTripGroups.map((grp) => (
                  <option key={grp} value={grp} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                Trip Photo Memory (Optional)
              </label>
              <input
                ref={memoryPhotoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handleAttachMemoryPhoto(e)}
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => memoryPhotoInputRef.current?.click()}
                  className="larga-btn-secondary px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  {form.photoUrl ? 'Change photo' : 'Attach photo'}
                </button>
                {form.photoUrl && (
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, photoUrl: undefined, photoLabel: '' }))}
                    className="text-[11px] font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
              {form.photoUrl && (
                <div className="mt-2 flex items-center gap-2">
                  <img
                    src={form.photoUrl}
                    alt="Memory preview"
                    className="w-10 h-10 rounded-lg object-cover border border-[var(--border-hairline)] shrink-0"
                  />
                  <input
                    type="text"
                    value={form.photoLabel}
                    onChange={(e) => setForm((f) => ({ ...f, photoLabel: e.target.value }))}
                    placeholder="Photo caption..."
                    className="larga-input flex-1 px-2.5 py-1.5 rounded-lg text-[11px]"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
              Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Terminal bay, seat notes, or trip highlights..."
              className="larga-input w-full px-3 py-2.5 rounded-xl text-xs"
            />
          </div>

          {/* Branded Visit Confirmation Switch */}
          <div className="flex items-center justify-between gap-4 p-3.5 rounded-2xl larga-elevated">
            <div>
              <div className="font-bold text-[var(--text-primary)]">
                Mark destination as visited
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                Turn off if you only passed through in transit.
              </div>
            </div>
            <ToggleSwitch
              checked={form.visitConfirmed}
              onChange={(v) => setForm((f) => ({ ...f, visitConfirmed: v }))}
              label="Mark destination as visited"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="larga-btn-secondary px-5 py-2.5 rounded-full font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="larga-btn-primary px-6 py-2.5 rounded-full font-bold cursor-pointer"
            >
              {editingId ? 'Save Changes' : 'Save Trip'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Journey Detail Modal */}
      <Modal
        open={Boolean(detailJourney)}
        onClose={() => setDetailJourney(null)}
        title={
          detailJourney
            ? `${detailJourney.originName} → ${detailJourney.destinationName}`
            : ''
        }
        subtitle={
          detailJourney ? `${detailJourney.operator} · ${formatShortDate(detailJourney.date)}` : ''
        }
      >
        {detailJourney && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="larga-elevated rounded-xl p-3">
                <div className="text-[var(--text-muted)]">Mode</div>
                <div className="mt-1 font-bold inline-flex items-center gap-1.5">
                  <ModeIcon mode={detailJourney.mode} className="w-3.5 h-3.5" />
                  {TRANSPORT_MODE_META[detailJourney.mode].label}
                </div>
              </div>
              <div className="larga-elevated rounded-xl p-3">
                <div className="text-[var(--text-muted)]">Fare ({detailJourney.expenseSource})</div>
                <div className="mt-1 text-base font-bold font-mono-code">
                  {formatMoney(detailJourney.farePhp, currency)}
                </div>
              </div>
              <div className="larga-elevated rounded-xl p-3">
                <div className="text-[var(--text-muted)]">Distance</div>
                <div className="mt-1 font-mono-code font-bold">
                  {formatDistance(detailJourney.distanceKm)}
                </div>
              </div>
              <div className="larga-elevated rounded-xl p-3">
                <div className="text-[var(--text-muted)]">Visit Status</div>
                <div className="mt-1 font-bold text-[var(--text-primary)]">
                  {detailJourney.visitConfirmed ? 'Confirmed Visited' : 'Transit Only'}
                </div>
              </div>
            </div>
            {detailJourney.tripGroup && (
              <div className="larga-elevated rounded-xl p-3 flex items-center justify-between gap-2">
                <span className="text-[var(--text-muted)] inline-flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" /> Trip Group
                </span>
                <span className="font-bold text-[var(--text-primary)]">{detailJourney.tripGroup}</span>
              </div>
            )}
            {detailJourney.notes && (
              <div className="larga-elevated rounded-xl p-3">
                <div className="text-[var(--text-muted)] mb-1">Notes</div>
                <p className="text-[var(--text-primary)]">{detailJourney.notes}</p>
              </div>
            )}
            {detailJourney.photoUrl && (
              <div className="larga-elevated rounded-2xl p-3 space-y-2">
                <div className="font-bold text-[var(--text-primary)] inline-flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5" /> {detailJourney.photoLabel || 'Trip Photo Memory'}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxImage({
                      url: detailJourney.photoUrl!,
                      caption: detailJourney.photoLabel || `${detailJourney.originName} → ${detailJourney.destinationName}`,
                    })
                  }
                  className="block w-full cursor-zoom-in"
                >
                  <img
                    src={detailJourney.photoUrl}
                    alt={detailJourney.photoLabel || 'Trip memory'}
                    className="w-full max-h-52 object-cover rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
                  />
                </button>
              </div>
            )}
            {detailJourney.receiptUrl && (
              <div className="larga-elevated rounded-2xl p-3 space-y-2">
                <div className="font-bold text-[var(--text-primary)] inline-flex items-center gap-1.5">
                  <Receipt className="w-3.5 h-3.5" /> Attached Receipt Proof
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxImage({
                      url: detailJourney.receiptUrl!,
                      caption: `Receipt · ${detailJourney.operator} (${formatShortDate(detailJourney.date)})`,
                    })
                  }
                  className="block w-full cursor-zoom-in"
                >
                  <img
                    src={detailJourney.receiptUrl}
                    alt="Trip receipt"
                    className="w-full max-h-48 object-contain rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
                  />
                </button>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const destId = detailJourney.destinationId;
                  setDetailJourney(null);
                  focusDestinationOnMap(destId);
                }}
                className="larga-btn-primary px-4 py-2 rounded-full font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5" />
                View on Explore Map
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Fullscreen Photo / Receipt Lightbox */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
            aria-label="Close photo preview"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxImage.url}
            alt={lightboxImage.caption}
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[82vh] rounded-2xl object-contain border border-white/20"
          />
          <div className="mt-3 text-xs font-bold text-white/90 text-center">
            {lightboxImage.caption}
          </div>
        </div>
      )}

      {/* Confirm Delete Trip Dialog */}
      <ConfirmDialog
        open={Boolean(confirmDeleteJourney)}
        onClose={() => setConfirmDeleteJourney(null)}
        onConfirm={() => {
          if (confirmDeleteJourney) deleteJourney(confirmDeleteJourney.id);
        }}
        actionType="delete"
        title="Delete This Trip?"
        description="This will permanently remove this trip from your travel logbook and recalculate your spending totals."
        confirmLabel="Yes, Delete Trip"
        details={
          confirmDeleteJourney
            ? [
                {
                  label: 'Route',
                  value: `${confirmDeleteJourney.originName} → ${confirmDeleteJourney.destinationName}`,
                },
                { label: 'Date', value: formatShortDate(confirmDeleteJourney.date) },
                {
                  label: 'Fare',
                  value: formatMoney(confirmDeleteJourney.farePhp, currency),
                },
              ]
            : undefined
        }
      />

      {/* Confirm Edit Trip Dialog */}
      <ConfirmDialog
        open={Boolean(pendingEditPayload)}
        onClose={() => setPendingEditPayload(null)}
        onConfirm={() => {
          if (!pendingEditPayload) return;
          updateJourney(pendingEditPayload.id, pendingEditPayload.payload);
          setPendingEditPayload(null);
          setFormOpen(false);
        }}
        actionType="edit"
        title="Save Trip Changes?"
        description="Confirm updating this trip record in your travel logbook and spending analytics."
        confirmLabel="Yes, Save Changes"
        details={
          pendingEditPayload
            ? [
                {
                  label: 'Route',
                  value: `${pendingEditPayload.payload.originName} → ${pendingEditPayload.payload.destinationName}`,
                },
                {
                  label: 'Date',
                  value: `${formatShortDate(pendingEditPayload.payload.date)} · ${pendingEditPayload.payload.time}`,
                },
                {
                  label: 'Mode & Operator',
                  value: `${TRANSPORT_MODE_META[pendingEditPayload.payload.mode].label} · ${pendingEditPayload.payload.operator}`,
                },
                {
                  label: 'Fare',
                  value: formatMoney(pendingEditPayload.payload.farePhp, currency),
                },
              ]
            : undefined
        }
      />
    </div>
  );
};
