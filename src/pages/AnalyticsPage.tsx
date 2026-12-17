import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  AreaChart,
  Area,
  CartesianGrid,
  Cell,
} from 'recharts';
import { Download, TrendingDown, TrendingUp, ArrowRight, FileText } from 'lucide-react';
import { Leaf as JigLeaf, Lightbulb as JigLightbulb } from 'jiggicons-react';
import { useLarga } from '../context/LargaContext';
import type { TransportMode } from '../types/larga';
import { LargaSelect, ModeIcon, PillToggle } from '../components/ui/Primitives';
import {
  ALL_TRANSPORT_MODES,
  CO2_KG_PER_PASSENGER_KM,
  formatDistance,
  formatMoney,
  PRIVATE_CAR_CO2_KG_PER_KM,
  TRANSPORT_MODE_META,
} from '../utils/format';
import {
  generateBudgetInsights,
  openReimbursementPdfReport,
} from '../utils/commuterTools';

export const AnalyticsPage: React.FC = () => {
  const { state, metrics, pushToast } = useLarga();
  const [period, setPeriod] = useState<'all' | '90d' | '30d'>('all');
  const [modeFilter, setModeFilter] = useState<'all' | TransportMode>('all');

  const currency = state.settings.currency;
  const isDark = state.settings.theme === 'dark';

  // Pure monochrome ink palette for charts
  const inkPrimary = isDark ? '#f5f5f3' : '#141414';
  const gridStroke = isDark ? '#2e2e2e' : '#e4e4e0';
  const axisColor = isDark ? '#9a9a94' : '#666660';
  const monoBarShades = isDark
    ? ['#f5f5f3', '#d4d4d0', '#a3a39e', '#73736e', '#52524e', '#383834']
    : ['#141414', '#383836', '#5e5e5a', '#858580', '#adad9f', '#cfcfca'];

  const tooltipStyle = {
    backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
    border: `1.5px solid ${inkPrimary}`,
    borderRadius: '12px',
    fontSize: '12px',
    color: inkPrimary,
    boxShadow: isDark ? '2px 3px 0px #f5f5f3' : '2px 3px 0px #141414',
  };

  const filteredJourneys = useMemo(() => {
    const cutoff =
      period === '30d' ? '2026-11-08' : period === '90d' ? '2026-09-08' : '2000-01-01';
    return state.journeys.filter((j) => {
      if (j.date < cutoff) return false;
      if (modeFilter !== 'all' && j.mode !== modeFilter) return false;
      return true;
    });
  }, [state.journeys, period, modeFilter]);

  const monthlyData = useMemo(() => {
    const byMonth: Record<string, { month: string; spend: number; trips: number; km: number }> = {};
    for (const j of filteredJourneys) {
      const m = j.date.slice(0, 7);
      if (!byMonth[m]) byMonth[m] = { month: m, spend: 0, trips: 0, km: 0 };
      byMonth[m].spend += j.farePhp;
      byMonth[m].trips += 1;
      byMonth[m].km += j.distanceKm;
    }
    return Object.values(byMonth).sort((a, b) => a.month.localeCompare(b.month));
  }, [filteredJourneys]);

  const modeBreakdown = useMemo(() => {
    const map: Record<string, { mode: TransportMode; name: string; spend: number; trips: number }> =
      {};
    for (const j of filteredJourneys) {
      if (!map[j.mode]) {
        map[j.mode] = {
          mode: j.mode,
          name: TRANSPORT_MODE_META[j.mode].shortLabel,
          spend: 0,
          trips: 0,
        };
      }
      map[j.mode].spend += j.farePhp;
      map[j.mode].trips += 1;
    }
    return Object.values(map).sort((a, b) => b.spend - a.spend);
  }, [filteredJourneys]);

  const topRoutes = useMemo(() => {
    const map: Record<
      string,
      { origin: string; destination: string; spend: number; trips: number; km: number }
    > = {};
    for (const j of filteredJourneys) {
      const key = `${j.originName} → ${j.destinationName}`;
      if (!map[key]) {
        map[key] = {
          origin: j.originName,
          destination: j.destinationName,
          spend: 0,
          trips: 0,
          km: 0,
        };
      }
      map[key].spend += j.farePhp;
      map[key].trips += 1;
      map[key].km += j.distanceKm;
    }
    return Object.values(map)
      .sort((a, b) => b.spend - a.spend)
      .slice(0, 5);
  }, [filteredJourneys]);

  const filteredSpend = filteredJourneys.reduce((acc, j) => acc + j.farePhp, 0);
  const filteredKm = filteredJourneys.reduce((acc, j) => acc + j.distanceKm, 0);
  const avgFare = filteredJourneys.length ? filteredSpend / filteredJourneys.length : 0;

  const latestMonth = monthlyData[monthlyData.length - 1];
  const prevMonth = monthlyData[monthlyData.length - 2];
  const momDeltaPct =
    latestMonth && prevMonth && prevMonth.spend > 0
      ? Math.round(((latestMonth.spend - prevMonth.spend) / prevMonth.spend) * 100)
      : 0;

  const budgetUsagePct = Math.min(
    100,
    Math.round(
      (metrics.thisMonthExpensesPhp / Math.max(1, state.settings.monthlyBudgetPhp)) * 100
    )
  );
  const remainingBudgetPhp = Math.max(
    0,
    state.settings.monthlyBudgetPhp - metrics.thisMonthExpensesPhp
  );

  const handleExportCsv = () => {
    const headers = [
      'Date',
      'Origin',
      'Destination',
      'Mode',
      'Operator',
      'DistanceKm',
      'FarePHP',
      'Source',
    ];
    const rows = filteredJourneys.map((j) =>
      [
        j.date,
        j.originName,
        j.destinationName,
        j.mode,
        `"${j.operator}"`,
        j.distanceKm,
        j.farePhp,
        j.expenseSource,
      ].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `larga-spending-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({
      title: 'Spending report exported (CSV)',
      description: `${filteredJourneys.length} trip records included.`,
      variant: 'success',
    });
  };

  const maxRouteSpend = topRoutes[0]?.spend || 1;
  const budgetInsights = useMemo(() => generateBudgetInsights(state), [state]);

  const handleOpenPdfReport = () => {
    const blocks = state.ledgerBlocks || [];
    openReimbursementPdfReport({
      travelerName: state.profile.name,
      username: state.profile.username,
      passportId: state.profile.passportId,
      journeys: filteredJourneys,
      currency,
      chainHeadHash: blocks.length > 0 ? blocks[blocks.length - 1].blockHash : undefined,
      dateRangeLabel: period === '30d' ? 'Last 30 Days' : period === '90d' ? 'Last 90 Days' : 'All Time',
    });
  };

  // Eco-Transit & Carbon Footprint Estimator (kg CO₂e)
  const ecoMetrics = useMemo(() => {
    let totalCo2Kg = 0;
    let savedVsCarKg = 0;
    let publicTransitKm = 0;
    const byMode: Record<TransportMode, { co2Kg: number; km: number }> = {
      bus: { co2Kg: 0, km: 0 },
      jeepney: { co2Kg: 0, km: 0 },
      taxi: { co2Kg: 0, km: 0 },
      train: { co2Kg: 0, km: 0 },
      ferry: { co2Kg: 0, km: 0 },
      airplane: { co2Kg: 0, km: 0 },
      other: { co2Kg: 0, km: 0 },
    };

    for (const j of filteredJourneys) {
      const factor = CO2_KG_PER_PASSENGER_KM[j.mode] ?? 0.11;
      const co2 = j.distanceKm * factor;
      totalCo2Kg += co2;
      byMode[j.mode].co2Kg += co2;
      byMode[j.mode].km += j.distanceKm;

      if (j.mode === 'bus' || j.mode === 'jeepney' || j.mode === 'train' || j.mode === 'ferry') {
        publicTransitKm += j.distanceKm;
        savedVsCarKg += Math.max(0, j.distanceKm * (PRIVATE_CAR_CO2_KG_PER_KM - factor));
      }
    }

    const avgGramsPerKm = filteredKm > 0 ? Math.round((totalCo2Kg * 1000) / filteredKm) : 0;
    const modeRows = ALL_TRANSPORT_MODES.map((m) => ({
      mode: m,
      label: TRANSPORT_MODE_META[m].shortLabel,
      co2Kg: Number(byMode[m].co2Kg.toFixed(1)),
      km: byMode[m].km,
    }))
      .filter((r) => r.km > 0)
      .sort((a, b) => b.co2Kg - a.co2Kg);

    const treesEquivalent = Math.max(0, Number((savedVsCarKg / 21).toFixed(1)));

    return {
      totalCo2Kg: Number(totalCo2Kg.toFixed(1)),
      savedVsCarKg: Number(savedVsCarKg.toFixed(1)),
      publicTransitKm,
      avgGramsPerKm,
      treesEquivalent,
      modeRows,
    };
  }, [filteredJourneys, filteredKm]);

  return (
    <div className="space-y-6">
      {/* 1. Clean Single-Row Editorial Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-sketch text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-tight">
            <span className="ink-highlight">Spending &amp; Insights</span>
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Your monthly budget, fare trends, transport habits, and top routes — counted once with zero duplicates.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap xl:flex-nowrap">
          <PillToggle
            size="sm"
            value={period}
            onChange={setPeriod}
            options={[
              { value: 'all', label: 'All Time' },
              { value: '90d', label: '90d' },
              { value: '30d', label: '30d' },
            ]}
          />
          <div className="w-36 shrink-0">
            <LargaSelect
              value={modeFilter}
              onChange={(v) => setModeFilter(v as 'all' | TransportMode)}
              options={[
                { value: 'all', label: 'All Modes' },
                ...ALL_TRANSPORT_MODES.map((m) => ({
                  value: m,
                  label: TRANSPORT_MODE_META[m].label,
                  icon: <ModeIcon mode={m} className="w-3.5 h-3.5" />,
                })),
              ]}
            />
          </div>
          <div className="inline-flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleOpenPdfReport}
              className="larga-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 shrink-0" />
              PDF Report
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="larga-btn-primary px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              Export CSV
            </button>
          </div>
        </div>
      </div>

      {/* Smart Budget Insights (#16) */}
      {budgetInsights.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          {budgetInsights.map((ins) => (
            <div
              key={ins.id}
              className="larga-surface rounded-2xl p-4 flex items-start gap-3"
            >
              <JigLightbulb size={18} className="text-[var(--text-primary)] shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-bold text-[var(--text-primary)]">{ins.title}</div>
                <div className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                  {ins.detail}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 2. Hero Financial Pair: Inverted Black Budget Card (5 cols) + Monochrome Area Chart (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Inverted Apple-Card Style Monthly Budget Card */}
        <div className="lg:col-span-5 rounded-3xl p-6 bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-2 border-[var(--border-strong)] flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-widest opacity-75">
                December 2026 Budget
              </span>
              <span className="font-mono-code text-xs font-bold px-2.5 py-0.5 rounded-full border border-current/30">
                {budgetUsagePct}% used
              </span>
            </div>

            <div>
              <div className="font-mono-code text-4xl sm:text-5xl font-bold tracking-tight">
                {formatMoney(metrics.thisMonthExpensesPhp, currency)}
              </div>
              <div className="text-xs opacity-75 mt-1">
                {formatMoney(remainingBudgetPhp, currency)} remaining of{' '}
                {formatMoney(state.settings.monthlyBudgetPhp, currency)} limit
              </div>
            </div>

            <div className="h-2.5 rounded-full bg-current/20 overflow-hidden">
              <div
                className="h-full rounded-full bg-current transition-all duration-500"
                style={{ width: `${budgetUsagePct}%` }}
              />
            </div>
          </div>

          {/* Deduplicated Source Breakdown tucked cleanly inside */}
          <div className="pt-4 border-t border-current/20 space-y-2.5">
            <div className="text-[10px] font-bold uppercase tracking-widest opacity-70">
              All-Time Sources · No Double-Counting
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl border border-current/20 p-2.5">
                <div className="text-[10px] opacity-70">Ticket-Linked</div>
                <div className="font-mono-code font-bold mt-0.5">
                  {formatMoney(metrics.expenseBreakdown.ticketLinkedJourneysPhp, currency)}
                </div>
              </div>
              <div className="rounded-xl border border-current/20 p-2.5">
                <div className="text-[10px] opacity-70">Upcoming</div>
                <div className="font-mono-code font-bold mt-0.5">
                  {formatMoney(metrics.expenseBreakdown.unlinkedTicketsPhp, currency)}
                </div>
              </div>
              <div className="rounded-xl border border-current/20 p-2.5">
                <div className="text-[10px] opacity-70">Manual</div>
                <div className="font-mono-code font-bold mt-0.5">
                  {formatMoney(metrics.expenseBreakdown.manualJourneysPhp, currency)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Monochrome Monthly Spending Trend */}
        <div className="lg:col-span-7 larga-surface rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <h2 className="font-sketch text-2xl font-bold text-[var(--text-primary)]">
                Spending Over Time
              </h2>
              <div className="flex items-center gap-3 flex-wrap mt-1 text-xs text-[var(--text-secondary)]">
                <span>
                  Total:{' '}
                  <strong className="font-mono-code text-[var(--text-primary)]">
                    {formatMoney(filteredSpend, currency)}
                  </strong>
                </span>
                <span>·</span>
                <span>
                  Avg:{' '}
                  <strong className="font-mono-code text-[var(--text-primary)]">
                    {formatMoney(avgFare, currency)}
                  </strong>
                </span>
                <span>·</span>
                <span className="font-mono-code">{formatDistance(filteredKm)}</span>
              </div>
            </div>

            <span className="inline-flex items-center gap-1 font-mono-code text-xs font-bold px-3 py-1 rounded-full border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-elevated)] shrink-0">
              {momDeltaPct <= 0 ? (
                <TrendingDown className="w-3.5 h-3.5" />
              ) : (
                <TrendingUp className="w-3.5 h-3.5" />
              )}
              {momDeltaPct > 0 ? '+' : ''}
              {momDeltaPct}% MoM
            </span>
          </div>

          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="largaInkFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={inkPrimary} stopOpacity={0.22} />
                    <stop offset="95%" stopColor={inkPrimary} stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="month" stroke={axisColor} fontSize={11} tickLine={false} />
                <YAxis stroke={axisColor} fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="spend"
                  name="Spend (₱)"
                  stroke={inkPrimary}
                  fill="url(#largaInkFill)"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 3. Bottom Insights Grid: Spend by Mode (7 cols) + Habits & Top Routes (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Spend by Mode Monochrome Bar Chart + Share List */}
        <div className="lg:col-span-7 larga-surface rounded-3xl p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="font-sketch text-2xl font-bold text-[var(--text-primary)]">
              <span className="ink-highlight">Spend by Transport Mode</span>
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Total fares and ride share across every transport mode in your selection.
            </p>
          </div>

          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={modeBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="name" stroke={axisColor} fontSize={11} tickLine={false} />
                <YAxis stroke={axisColor} fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="spend" name="Spend (₱)" radius={[10, 10, 0, 0]}>
                  {modeBreakdown.map((entry, idx) => (
                    <Cell
                      key={entry.mode}
                      fill={monoBarShades[idx % monoBarShades.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2 border-t border-[var(--border-hairline)]">
            {modeBreakdown.map((m) => {
              const pct = filteredSpend > 0 ? Math.round((m.spend / filteredSpend) * 100) : 0;
              return (
                <div key={m.mode} className="larga-elevated rounded-2xl p-3 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold inline-flex items-center gap-1.5">
                      <ModeIcon mode={m.mode} className="w-3.5 h-3.5" />
                      {m.name}
                    </span>
                    <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
                      {pct}%
                    </span>
                  </div>
                  <div className="font-mono-code text-sm font-bold text-[var(--text-primary)]">
                    {formatMoney(m.spend, currency)}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {m.trips} {m.trips === 1 ? 'ride' : 'rides'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Transit Habits + Ranked Top Spend Routes */}
        <div className="lg:col-span-5 larga-surface rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <h2 className="font-sketch text-2xl font-bold text-[var(--text-primary)]">
              <span className="ink-highlight">Transit Habits</span>
            </h2>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="larga-elevated rounded-2xl p-3">
                <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Most Used
                </div>
                <div className="font-bold text-sm mt-0.5 inline-flex items-center gap-1.5">
                  <ModeIcon mode={metrics.mostUsedMode} className="w-3.5 h-3.5" />
                  {TRANSPORT_MODE_META[metrics.mostUsedMode].label}
                </div>
              </div>
              <div className="larga-elevated rounded-2xl p-3">
                <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Least Used
                </div>
                <div className="font-bold text-sm mt-0.5 inline-flex items-center gap-1.5">
                  <ModeIcon mode={metrics.leastUsedMode} className="w-3.5 h-3.5" />
                  {TRANSPORT_MODE_META[metrics.leastUsedMode].label}
                </div>
              </div>
              <div className="larga-elevated rounded-2xl p-3 col-span-2">
                <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Most Traveled Route
                </div>
                <div className="font-bold text-sm mt-0.5 truncate">
                  {metrics.mostTraveledRoute}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Top Spend Routes
            </div>
            <div className="space-y-3">
              {topRoutes.map((r) => {
                const widthPct = Math.max(8, Math.round((r.spend / maxRouteSpend) * 100));
                return (
                  <div key={`${r.origin}-${r.destination}`} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[var(--text-primary)] truncate inline-flex items-center gap-1">
                        {r.origin}
                        <ArrowRight className="w-3 h-3 text-[var(--text-muted)] shrink-0" />
                        {r.destination}
                        <span className="font-normal text-[var(--text-muted)]">({r.trips}×)</span>
                      </span>
                      <span className="font-mono-code font-bold shrink-0">
                        {formatMoney(r.spend, currency)}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--text-primary)]"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Eco-Transit & Carbon Footprint Estimator */}
      <div className="larga-surface rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="font-sketch text-2xl font-bold text-[var(--text-primary)] inline-flex items-center gap-2">
              <JigLeaf size={20} />
              <span className="ink-highlight">Eco-Transit &amp; Carbon Footprint</span>
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Estimated CO₂ emissions across your selected rides and savings from taking shared public transit over a private car.
            </p>
          </div>
          <span className="text-[11px] font-mono-code font-bold px-3 py-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] self-start sm:self-auto">
            {ecoMetrics.avgGramsPerKm} g CO₂ / km avg
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="larga-elevated rounded-2xl p-4">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Estimated Emissions
            </div>
            <div className="font-mono-code text-2xl font-bold text-[var(--text-primary)] mt-1">
              {ecoMetrics.totalCo2Kg.toLocaleString('en-PH')} kg
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
              CO₂e across {formatDistance(filteredKm)}
            </div>
          </div>

          <div className="larga-elevated rounded-2xl p-4 border-[1.5px] border-[var(--border-strong)]">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Saved via Public Transit
            </div>
            <div className="font-mono-code text-2xl font-bold text-[var(--text-primary)] mt-1">
              -{ecoMetrics.savedVsCarKg.toLocaleString('en-PH')} kg
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
              vs. driving a solo car ({formatDistance(ecoMetrics.publicTransitKm)} shared)
            </div>
          </div>

          <div className="larga-elevated rounded-2xl p-4">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Annual Tree Equivalent
            </div>
            <div className="font-mono-code text-2xl font-bold text-[var(--text-primary)] mt-1">
              {ecoMetrics.treesEquivalent} trees
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
              CO₂ absorbed per year (~21 kg / tree)
            </div>
          </div>
        </div>

        {ecoMetrics.modeRows.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
            {ecoMetrics.modeRows.map((row) => {
              const share =
                ecoMetrics.totalCo2Kg > 0
                  ? Math.round((row.co2Kg / ecoMetrics.totalCo2Kg) * 100)
                  : 0;
              return (
                <div key={row.mode} className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--text-primary)] inline-flex items-center gap-1.5">
                      <ModeIcon mode={row.mode} className="w-3.5 h-3.5" />
                      {row.label}
                    </span>
                    <span className="font-mono-code font-bold text-[var(--text-secondary)]">
                      {row.co2Kg} kg ({share}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--text-primary)]"
                      style={{ width: `${Math.max(6, share)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
