import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  CartesianGrid,
} from 'recharts';
import { Download, TrendingUp, Wallet, Route, Compass } from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import type { TransportMode } from '../types/larga';
import { PillToggle, SectionHeader, StatCard } from '../components/ui/Primitives';
import {
  ALL_TRANSPORT_MODES,
  formatDistance,
  formatMoney,
  TRANSPORT_MODE_META,
} from '../utils/format';

export const AnalyticsPage: React.FC = () => {
  const { state, metrics, pushToast } = useLarga();
  const [period, setPeriod] = useState<'all' | '90d' | '30d'>('all');
  const [modeFilter, setModeFilter] = useState<'all' | TransportMode>('all');

  const currency = state.settings.currency;
  const isDark = state.settings.theme === 'dark';
  const gridStroke = isDark ? '#2e3238' : '#e2e5e9';
  const axisColor = isDark ? '#9ca3af' : '#525866';
  const tooltipStyle = {
    backgroundColor: isDark ? '#1e2023' : '#ffffff',
    border: `1px solid ${gridStroke}`,
    borderRadius: '10px',
    fontSize: '12px',
    color: isDark ? '#f4f5f6' : '#16181a',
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
    const map: Record<string, { mode: TransportMode; name: string; spend: number; trips: number; color: string }> = {};
    for (const j of filteredJourneys) {
      if (!map[j.mode]) {
        map[j.mode] = {
          mode: j.mode,
          name: TRANSPORT_MODE_META[j.mode].label,
          spend: 0,
          trips: 0,
          color: TRANSPORT_MODE_META[j.mode].color,
        };
      }
      map[j.mode].spend += j.farePhp;
      map[j.mode].trips += 1;
    }
    return Object.values(map).sort((a, b) => b.spend - a.spend);
  }, [filteredJourneys]);

  const topRoutes = useMemo(() => {
    const map: Record<string, { route: string; spend: number; trips: number; km: number }> = {};
    for (const j of filteredJourneys) {
      const key = `${j.originName} → ${j.destinationName}`;
      if (!map[key]) map[key] = { route: key, spend: 0, trips: 0, km: 0 };
      map[key].spend += j.farePhp;
      map[key].trips += 1;
      map[key].km += j.distanceKm;
    }
    return Object.values(map).sort((a, b) => b.spend - a.spend).slice(0, 6);
  }, [filteredJourneys]);

  const filteredSpend = filteredJourneys.reduce((acc, j) => acc + j.farePhp, 0);
  const filteredKm = filteredJourneys.reduce((acc, j) => acc + j.distanceKm, 0);

  // Month-over-month comparison (latest 2 months in monthlyData)
  const latestMonth = monthlyData[monthlyData.length - 1];
  const prevMonth = monthlyData[monthlyData.length - 2];
  const momDeltaPct =
    latestMonth && prevMonth && prevMonth.spend > 0
      ? Math.round(((latestMonth.spend - prevMonth.spend) / prevMonth.spend) * 100)
      : 0;

  const handleExportCsv = () => {
    const headers = ['Date', 'Origin', 'Destination', 'Mode', 'Operator', 'DistanceKm', 'FarePHP', 'Source'];
    const rows = filteredJourneys.map((j) =>
      [j.date, j.originName, j.destinationName, j.mode, `"${j.operator}"`, j.distanceKm, j.farePhp, j.expenseSource].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `larga-travel-analytics-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({
      title: 'Analytics report exported (CSV)',
      description: `${filteredJourneys.length} journey records included.`,
      variant: 'success',
    });
  };

  const budgetUsagePct = Math.min(
    100,
    Math.round((metrics.thisMonthExpensesPhp / Math.max(1, state.settings.monthlyBudgetPhp)) * 100)
  );

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Transportation Analytics &amp; Insights"
        subtitle="Dynamic spending breakdowns, transit habits, route comparisons, and deduplicated expense tracking."
        action={
          <>
            <PillToggle
              size="sm"
              value={period}
              onChange={setPeriod}
              options={[
                { value: 'all', label: 'All Time' },
                { value: '90d', label: 'Last 90d' },
                { value: '30d', label: 'Last 30d' },
              ]}
            />
            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value as 'all' | TransportMode)}
              className="larga-input px-3 py-1.5 rounded-lg text-xs"
              aria-label="Filter by mode"
            >
              <option value="all">All Modes</option>
              {ALL_TRANSPORT_MODES.map((m) => (
                <option key={m} value={m}>
                  {TRANSPORT_MODE_META[m].label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleExportCsv}
              className="larga-btn-primary px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </>
        }
      />

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard
          label="Filtered Journey Spend"
          value={formatMoney(filteredSpend, currency)}
          sublabel={`Avg ${formatMoney(filteredJourneys.length ? filteredSpend / filteredJourneys.length : 0, currency)} / trip`}
          icon={<Wallet className="w-4 h-4" />}
        />
        <StatCard
          label="Total Distance"
          value={formatDistance(filteredKm)}
          sublabel={`${filteredJourneys.length} journeys in selection`}
          icon={<Route className="w-4 h-4" />}
        />
        <StatCard
          label="MoM Spend Change"
          value={`${momDeltaPct > 0 ? '+' : ''}${momDeltaPct}%`}
          sublabel={
            latestMonth && prevMonth
              ? `${latestMonth.month} vs ${prevMonth.month}`
              : 'Need 2+ months to compare'
          }
          icon={<TrendingUp className="w-4 h-4" />}
        />
        <StatCard
          label="Exploration Rate"
          value={`${metrics.explorationPercent}%`}
          sublabel={`${metrics.totalDestinationsVisited} confirmed · ${metrics.regionsVisitedCount} regions`}
          icon={<Compass className="w-4 h-4" />}
        />
      </div>

      {/* Monthly Budget + Deduplication Transparency */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="larga-surface rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Monthly Transportation Budget
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                December 2026 active spend vs. configured budget limit.
              </p>
            </div>
            <span className="font-mono-code text-xs font-semibold text-[var(--text-primary)]">
              {budgetUsagePct}%
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                budgetUsagePct > 90 ? 'bg-rose-500' : budgetUsagePct > 70 ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${budgetUsagePct}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-[var(--text-secondary)] font-mono-code">
            <span>Spent: {formatMoney(metrics.thisMonthExpensesPhp, currency)}</span>
            <span>Budget: {formatMoney(state.settings.monthlyBudgetPhp, currency)}</span>
          </div>
        </div>

        <div className="larga-surface rounded-xl p-5 space-y-2.5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Where Your Fares Come From (No Double-Counting)
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Scanned or booked tickets saved to your trips are only counted once in your total.
          </p>
          <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
            <div className="larga-elevated rounded-lg p-2.5">
              <div className="text-[11px] text-[var(--text-muted)]">Ticket-Linked</div>
              <div className="font-mono-code font-semibold mt-0.5">
                {formatMoney(metrics.expenseBreakdown.ticketLinkedJourneysPhp, currency)}
              </div>
            </div>
            <div className="larga-elevated rounded-lg p-2.5">
              <div className="text-[11px] text-[var(--text-muted)]">Upcoming Tickets</div>
              <div className="font-mono-code font-semibold mt-0.5">
                {formatMoney(metrics.expenseBreakdown.unlinkedTicketsPhp, currency)}
              </div>
            </div>
            <div className="larga-elevated rounded-lg p-2.5">
              <div className="text-[11px] text-[var(--text-muted)]">Manual Fares</div>
              <div className="font-mono-code font-semibold mt-0.5">
                {formatMoney(metrics.expenseBreakdown.manualJourneysPhp, currency)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="larga-surface rounded-xl p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-1">
            Monthly Spending Trend (PHP)
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mb-4">
            Interactive area chart of recorded transportation expenses across months.
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="month" stroke={axisColor} fontSize={11} />
                <YAxis stroke={axisColor} fontSize={11} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="spend"
                  name="Spend (₱)"
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="larga-surface rounded-xl p-5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-1">
            Mode Usage Distribution
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mb-4">
            Share of journeys by transportation mode.
          </p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={modeBreakdown}
                  dataKey="trips"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={3}
                >
                  {modeBreakdown.map((entry) => (
                    <Cell key={entry.mode} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-2 mt-2 justify-center">
            {modeBreakdown.map((m) => (
              <span key={m.mode} className="inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: m.color }} />
                {m.name} ({m.trips})
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Spend by Mode Bar Chart + Habits & Top Routes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="larga-surface rounded-xl p-5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-1">
            Expenses by Transportation Mode
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mb-4">
            Total fare spent per mode in Philippine Peso.
          </p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={modeBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="name" stroke={axisColor} fontSize={11} />
                <YAxis stroke={axisColor} fontSize={11} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="spend" name="Spend (₱)" radius={[6, 6, 0, 0]}>
                  {modeBreakdown.map((entry) => (
                    <Cell key={entry.mode} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="larga-surface rounded-xl p-5 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Transportation Habits &amp; Top Routes
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Behavioral insights computed from your full travel history.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="larga-elevated rounded-lg p-3">
              <div className="text-[var(--text-muted)]">Most Used Mode</div>
              <div className="font-semibold mt-0.5">
                {TRANSPORT_MODE_META[metrics.mostUsedMode].label}
              </div>
            </div>
            <div className="larga-elevated rounded-lg p-3">
              <div className="text-[var(--text-muted)]">Least Used Mode</div>
              <div className="font-semibold mt-0.5">
                {TRANSPORT_MODE_META[metrics.leastUsedMode].label}
              </div>
            </div>
            <div className="larga-elevated rounded-lg p-3">
              <div className="text-[var(--text-muted)]">Most Traveled Route</div>
              <div className="font-semibold mt-0.5 truncate">{metrics.mostTraveledRoute}</div>
            </div>
            <div className="larga-elevated rounded-lg p-3">
              <div className="text-[var(--text-muted)]">Top Destination</div>
              <div className="font-semibold mt-0.5 truncate">{metrics.mostVisitedDestination}</div>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
              Highest Spend Routes
            </div>
            {topRoutes.map((r) => (
              <div
                key={r.route}
                className="flex items-center justify-between text-xs py-1.5 border-b border-[var(--border-hairline)] last:border-b-0"
              >
                <span className="truncate pr-2 text-[var(--text-primary)]">
                  {r.route}{' '}
                  <span className="text-[var(--text-muted)]">({r.trips}×)</span>
                </span>
                <span className="font-mono-code font-semibold shrink-0">
                  {formatMoney(r.spend, currency)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
