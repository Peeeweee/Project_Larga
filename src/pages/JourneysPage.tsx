import React, { useEffect, useMemo, useState } from 'react';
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
} from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import type { ExpenseSource, Journey, JourneyStatus, TransportMode } from '../types/larga';
import {
  EmptyState,
  LargaSelect,
  Modal,
  ModeBadge,
  ModeIcon,
  PillToggle,
  SectionHeader,
  ToggleSwitch,
} from '../components/ui/Primitives';
import {
  ALL_TRANSPORT_MODES,
  formatDistance,
  formatMoney,
  formatShortDate,
  TRANSPORT_MODE_META,
} from '../utils/format';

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
  visitConfirmed: boolean;
}

const DEFAULT_FORM: JourneyFormState = {
  originId: 'davao-city',
  destinationId: 'tagum-city',
  mode: 'bus',
  operator: 'Bachelor Express',
  farePhp: '140',
  distanceKm: '55',
  date: '2026-12-07',
  time: '08:30',
  status: 'completed',
  expenseSource: 'manual',
  linkedTicketId: '',
  notes: '',
  visitConfirmed: true,
};

export const JourneysPage: React.FC = () => {
  const {
    state,
    addJourney,
    updateJourney,
    deleteJourney,
    focusDestinationOnMap,
    pendingOpenLogTrip,
    clearPendingOpenLogTrip,
  } = useLarga();

  const [viewMode, setViewMode] = useState<'timeline' | 'table'>('timeline');
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState<'all' | TransportMode>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<JourneyFormState>(DEFAULT_FORM);
  const [detailJourney, setDetailJourney] = useState<Journey | null>(null);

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
          const hay = `${j.originName} ${j.destinationName} ${j.operator} ${j.notes}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [state.journeys, modeFilter, dateFrom, dateTo, search]);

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
      visitConfirmed: j.visitConfirmed,
    });
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const origin = state.destinations.find((d) => d.id === form.originId);
    const dest = state.destinations.find((d) => d.id === form.destinationId);
    if (!origin || !dest) return;

    const payload = {
      originId: origin.id,
      originName: origin.name,
      destinationId: dest.id,
      destinationName: dest.name,
      mode: form.mode,
      operator: form.operator.trim() || 'Local Transit Operator',
      farePhp: Math.max(0, Number(form.farePhp) || 0),
      distanceKm: Math.max(0, Number(form.distanceKm) || 0),
      date: form.date,
      time: form.time,
      status: form.status,
      expenseSource: form.linkedTicketId ? ('ticket' as const) : form.expenseSource,
      linkedTicketId: form.linkedTicketId || undefined,
      notes: form.notes.trim(),
      visitConfirmed: form.visitConfirmed,
    };

    if (editingId) {
      updateJourney(editingId, payload);
    } else {
      addJourney(payload);
    }
    setFormOpen(false);
  };

  const currency = state.settings.currency;

  return (
    <div className="space-y-5">
      <SectionHeader
        title="My Journeys &amp; Travel History"
        subtitle="Complete personal ledger of your rides, fares, operators, and confirmed destination visits."
        action={
          <>
            <PillToggle
              size="sm"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'timeline', label: 'Timeline' },
                { value: 'table', label: 'Table' },
              ]}
            />
            <button
              type="button"
              onClick={openAddModal}
              className="larga-btn-primary px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Journey
            </button>
          </>
        }
      />

      {/* Filter Bar */}
      <div className="larga-surface rounded-xl p-3.5 grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="relative md:col-span-2">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by destination, origin, operator, or notes..."
            className="larga-input w-full pl-9 pr-3 py-2 rounded-lg text-xs"
          />
        </div>
        <LargaSelect
          value={modeFilter}
          onChange={(val) => setModeFilter(val as 'all' | TransportMode)}
          options={[
            { value: 'all', label: 'All Transport Modes' },
            ...ALL_TRANSPORT_MODES.map((m) => ({
              value: m,
              label: TRANSPORT_MODE_META[m].label,
              icon: <ModeIcon mode={m} className="w-3.5 h-3.5" />,
            })),
          ]}
        />
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="larga-input w-full px-2.5 py-2 rounded-lg text-xs"
            aria-label="Start date"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="larga-input w-full px-2.5 py-2 rounded-lg text-xs"
            aria-label="End date"
          />
        </div>
      </div>

      {/* Results */}
      {filteredJourneys.length === 0 ? (
        <EmptyState
          icon={<Route className="w-5 h-5" />}
          title="No matching journeys found"
          description="Try clearing your search or date filters, or record a new transportation journey."
          action={
            <button
              type="button"
              onClick={openAddModal}
              className="larga-btn-primary px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer"
            >
              Record New Journey
            </button>
          }
        />
      ) : viewMode === 'timeline' ? (
        <div className="space-y-3">
          {filteredJourneys.map((j) => (
            <div
              key={j.id}
              className="larga-surface rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-[var(--text-primary)]">
                    {j.originName} → {j.destinationName}
                  </span>
                  <ModeBadge mode={j.mode} />
                  <span className="text-[10px] uppercase font-mono-code px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-hairline)]">
                    {j.status}
                  </span>
                  {j.linkedTicketId && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono-code px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                      <TicketIcon className="w-2.5 h-2.5" /> Ticket Linked
                    </span>
                  )}
                  {!j.visitConfirmed && (
                    <button
                      type="button"
                      onClick={() => updateJourney(j.id, { visitConfirmed: true })}
                      className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 hover:bg-amber-500/25 cursor-pointer"
                    >
                      <CheckCircle2 className="w-2.5 h-2.5" /> Confirm Visit
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3 flex-wrap text-xs text-[var(--text-secondary)]">
                  <span>{j.operator}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> {formatShortDate(j.date)} at {j.time}
                  </span>
                  <span>·</span>
                  <span className="font-mono-code">{formatDistance(j.distanceKm)}</span>
                </div>

                {j.notes && (
                  <p className="text-xs text-[var(--text-muted)] line-clamp-1">{j.notes}</p>
                )}
              </div>

              <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
                <div className="text-right">
                  <div className="text-sm font-semibold font-mono-code text-[var(--text-primary)]">
                    {formatMoney(j.farePhp, currency)}
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)] capitalize">
                    {j.expenseSource} expense
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setDetailJourney(j)}
                    className="p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
                    title="View details"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => focusDestinationOnMap(j.destinationId)}
                    className="p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
                    title="View on Explore Map"
                  >
                    <MapPin className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(j)}
                    className="p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
                    title="Edit journey"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteJourney(j.id)}
                    className="p-2 rounded-lg text-[var(--text-secondary)] hover:bg-rose-500/15 hover:text-rose-500 cursor-pointer"
                    title="Delete journey"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="larga-surface rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-hairline)] text-[var(--text-secondary)] uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Route</th>
                <th className="py-3 px-4">Mode</th>
                <th className="py-3 px-4">Operator</th>
                <th className="py-3 px-4 text-right">Distance</th>
                <th className="py-3 px-4 text-right">Fare</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {filteredJourneys.map((j) => (
                <tr key={j.id} className="hover:bg-[var(--bg-hover)]/50">
                  <td className="py-3 px-4 whitespace-nowrap text-[var(--text-secondary)]">
                    {formatShortDate(j.date)}
                  </td>
                  <td className="py-3 px-4 font-medium text-[var(--text-primary)]">
                    {j.originName} → {j.destinationName}
                  </td>
                  <td className="py-3 px-4">
                    <ModeBadge mode={j.mode} />
                  </td>
                  <td className="py-3 px-4 text-[var(--text-secondary)]">{j.operator}</td>
                  <td className="py-3 px-4 text-right font-mono-code">
                    {formatDistance(j.distanceKm)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-code font-semibold">
                    {formatMoney(j.farePhp, currency)}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEditModal(j)}
                      className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] mr-2 cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteJourney(j.id)}
                      className="text-rose-500 hover:underline cursor-pointer"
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

      {/* Add / Edit Journey Modal — Branded Larga! Ink-Sketch Redesign */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Edit Trip' : 'Log a New Trip'}
        subtitle="Automatically updates your Home, Explore Map, Spending, and Badges."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5 text-xs">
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
                  onChange={(val) => setForm((f) => ({ ...f, originId: val }))}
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
                    onClick={() => setForm((f) => ({ ...f, mode: m }))}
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
            <div className="sm:col-span-6">
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                Operator / Carrier
              </label>
              <input
                type="text"
                value={form.operator}
                onChange={(e) => setForm((f) => ({ ...f, operator: e.target.value }))}
                placeholder="e.g. Bachelor Express, Cebu Pacific"
                className="larga-input w-full px-3 py-2.5 rounded-xl text-xs font-semibold"
                required
              />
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

          {/* Spacious Date & Time Row (No Cutoff) */}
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
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                Link Saved Ticket (Optional)
              </label>
              <LargaSelect
                value={form.linkedTicketId}
                onChange={(val) => setForm((f) => ({ ...f, linkedTicketId: val }))}
                options={[
                  {
                    value: '',
                    label: 'None (Manual Entry)',
                    sublabel: 'Count as a regular manual fare',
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
        subtitle={detailJourney ? `${detailJourney.operator} · ${formatShortDate(detailJourney.date)}` : ''}
      >
        {detailJourney && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="larga-elevated rounded-lg p-3">
                <div className="text-[var(--text-muted)]">Mode</div>
                <div className="mt-1">
                  <ModeBadge mode={detailJourney.mode} />
                </div>
              </div>
              <div className="larga-elevated rounded-lg p-3">
                <div className="text-[var(--text-muted)]">Fare ({detailJourney.expenseSource})</div>
                <div className="mt-1 text-base font-semibold font-mono-code">
                  {formatMoney(detailJourney.farePhp, currency)}
                </div>
              </div>
              <div className="larga-elevated rounded-lg p-3">
                <div className="text-[var(--text-muted)]">Distance</div>
                <div className="mt-1 font-mono-code font-semibold">
                  {formatDistance(detailJourney.distanceKm)}
                </div>
              </div>
              <div className="larga-elevated rounded-lg p-3">
                <div className="text-[var(--text-muted)]">Visit Confirmation</div>
                <div className="mt-1 font-medium text-[var(--text-primary)]">
                  {detailJourney.visitConfirmed ? 'Confirmed Visited' : 'Transit Only'}
                </div>
              </div>
            </div>
            {detailJourney.notes && (
              <div className="larga-elevated rounded-lg p-3">
                <div className="text-[var(--text-muted)] mb-1">Notes</div>
                <p className="text-[var(--text-primary)]">{detailJourney.notes}</p>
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
                className="larga-btn-primary px-3.5 py-2 rounded-lg font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5" />
                View on Explore Map
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
