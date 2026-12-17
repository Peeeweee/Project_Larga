import type {
  AvailableRoute,
  CurrencyCode,
  Journey,
  LargaState,
  TransportMode,
} from '../types/larga';
import { formatDistance, formatMoney, formatShortDate, TRANSPORT_MODE_META } from './format';

export interface LtfrbFareCheckResult {
  applicable: boolean;
  expectedPhp: number;
  discountedExpectedPhp: number;
  status: 'fair' | 'below' | 'high' | 'na';
  verdict: string;
  guideNote: string;
}

/**
 * #18 "Tama ba singil?" — Philippine LTFRB reference fare matrix
 * Cross-checks user fare against standard base + per-km LTFRB guides
 * (with mandatory 20% Student / Senior / PWD statutory discount option).
 */
export function checkLtfrbFare(
  mode: TransportMode,
  distanceKm: number,
  actualFarePhp: number,
  hasStatutoryDiscount = false
): LtfrbFareCheckResult {
  const km = Math.max(1, distanceKm || 1);
  let base = 0;
  let baseKm = 4;
  let perKm = 0;
  let guideNote = '';

  switch (mode) {
    case 'jeepney':
      base = 13;
      baseKm = 4;
      perKm = 1.8;
      guideNote = 'LTFRB PUJ Guide: ₱13 first 4 km + ₱1.80/km (Modern E-Jeep: ₱15 + ₱2.20/km)';
      break;
    case 'bus':
      base = 15;
      baseKm = 5;
      perKm = 2.65;
      guideNote = 'LTFRB Aircon Bus Guide: ₱15 first 5 km + ₱2.65/km';
      break;
    case 'taxi':
      base = 45;
      baseKm = 1;
      perKm = 13.5;
      guideNote = 'LTFRB Taxi Guide: ₱45 flagdown + ₱13.50/km (excl. waiting time)';
      break;
    case 'train':
      base = 13;
      baseKm = 2;
      perKm = 1.25;
      guideNote = 'DOTr Urban Rail Guide: ₱13–₱35 distance-based fare';
      break;
    default:
      return {
        applicable: false,
        expectedPhp: actualFarePhp,
        discountedExpectedPhp: Math.round(actualFarePhp * 0.8),
        status: 'na',
        verdict: 'Carrier-set fare (maritime/aviation tariff)',
        guideNote: 'Ferry and airline fares vary by carrier and booking window.',
      };
  }

  const rawExpected = base + Math.max(0, km - baseKm) * perKm;
  const expectedPhp = Math.round(rawExpected);
  const discountedExpectedPhp = Math.round(rawExpected * 0.8);
  const benchmark = hasStatutoryDiscount ? discountedExpectedPhp : expectedPhp;

  if (!actualFarePhp || actualFarePhp <= 0) {
    return {
      applicable: true,
      expectedPhp,
      discountedExpectedPhp,
      status: 'fair',
      verdict: `Expected ~₱${benchmark} (${hasStatutoryDiscount ? 'with 20% discount' : 'regular'})`,
      guideNote,
    };
  }

  const ratio = actualFarePhp / Math.max(1, benchmark);
  if (ratio > 1.28) {
    return {
      applicable: true,
      expectedPhp,
      discountedExpectedPhp,
      status: 'high',
      verdict: `Higher than LTFRB guide (~₱${benchmark} expected; +₱${Math.round(actualFarePhp - benchmark)})`,
      guideNote,
    };
  }
  if (ratio < 0.72) {
    return {
      applicable: true,
      expectedPhp,
      discountedExpectedPhp,
      status: 'below',
      verdict: `Below LTFRB estimate (~₱${benchmark} expected) — great fare!`,
      guideNote,
    };
  }
  return {
    applicable: true,
    expectedPhp,
    discountedExpectedPhp,
    status: 'fair',
    verdict: `Tama ang singil! Within LTFRB guide (~₱${benchmark} expected)`,
    guideNote,
  };
}

export interface BudgetInsight {
  id: string;
  title: string;
  detail: string;
  potentialSavingPhp?: number;
}

/**
 * #16 Smart Budget Insights — analyzes commute patterns to suggest real savings.
 */
export function generateBudgetInsights(state: LargaState): BudgetInsight[] {
  const insights: BudgetInsight[] = [];
  const journeys = state.journeys;
  if (journeys.length === 0) return insights;

  const railOrBusTrips = journeys.filter((j) => j.mode === 'train' || j.mode === 'bus');
  if (railOrBusTrips.length >= 4) {
    const railBusSpend = railOrBusTrips.reduce((a, j) => a + j.farePhp, 0);
    const estPassSaving = Math.max(60, Math.round(railBusSpend * 0.14));
    insights.push({
      id: 'insight-pass',
      title: `A weekly / stored-value pass could save ~₱${estPassSaving.toLocaleString('en-PH')}`,
      detail: `You logged ${railOrBusTrips.length} bus & rail rides totaling ₱${railBusSpend.toLocaleString('en-PH')}. Commuter passes or reloadable cards cut per-ride friction and fares.`,
      potentialSavingPhp: estPassSaving,
    });
  }

  const taxiTrips = journeys.filter((j) => j.mode === 'taxi');
  if (taxiTrips.length >= 2) {
    const taxiSpend = taxiTrips.reduce((a, j) => a + j.farePhp, 0);
    const saving = Math.round(taxiSpend * 0.55);
    insights.push({
      id: 'insight-taxi',
      title: `Swapping ${Math.min(3, taxiTrips.length)} taxi rides for public transit saves ~₱${saving.toLocaleString('en-PH')}`,
      detail: `Your taxi/ride-hailing spend is ₱${taxiSpend.toLocaleString('en-PH')} across ${taxiTrips.length} rides.`,
      potentialSavingPhp: saving,
    });
  }

  const discountTier = state.settings.discountTier || 'none';
  if (discountTier !== 'none') {
    const totalSaved = journeys.reduce((a, j) => a + (j.discountSavedPhp || 0), 0);
    const unapplied = journeys.filter((j) => !j.discountApplied && j.farePhp > 0).length;
    insights.push({
      id: 'insight-discount',
      title: `${discountTier.toUpperCase()} 20% Discount Tracker: ₱${totalSaved.toLocaleString('en-PH')} saved`,
      detail:
        unapplied > 0
          ? `Reminder: ${unapplied} logged rides don’t have the 20% statutory discount checked yet.`
          : 'All eligible rides have your 20% discount recorded!',
      potentialSavingPhp: totalSaved,
    });
  }

  const ym = new Date().toISOString().slice(0, 7);
  const thisMonthSpend = journeys
    .filter((j) => j.date.startsWith(ym))
    .reduce((a, j) => a + j.farePhp, 0);
  const remaining = state.settings.monthlyBudgetPhp - thisMonthSpend;
  if (remaining > 0) {
    insights.push({
      id: 'insight-budget-pace',
      title: `₱${remaining.toLocaleString('en-PH')} remaining in this month’s commute budget`,
      detail: `You’ve spent ₱${thisMonthSpend.toLocaleString('en-PH')} out of ₱${state.settings.monthlyBudgetPhp.toLocaleString('en-PH')}.`,
    });
  }

  return insights.slice(0, 3);
}

/**
 * #17 Reimbursement-Ready PDF Expense Report (Print-to-PDF)
 * Generates a clean liquidation sheet with verified trips, fares, and SHA-256 chain head.
 */
export function openReimbursementPdfReport(params: {
  travelerName: string;
  username: string;
  passportId: string;
  journeys: Journey[];
  currency: CurrencyCode;
  chainHeadHash?: string;
  dateRangeLabel: string;
}): void {
  const totalPhp = params.journeys.reduce((a, j) => a + j.farePhp, 0);
  const totalKm = params.journeys.reduce((a, j) => a + j.distanceKm, 0);
  const totalDiscountSaved = params.journeys.reduce((a, j) => a + (j.discountSavedPhp || 0), 0);

  const escapeHtml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const rowsHtml = params.journeys
    .map(
      (j, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>${escapeHtml(formatShortDate(j.date))} ${escapeHtml(j.time)}</td>
        <td><strong>${escapeHtml(j.originName)} → ${escapeHtml(j.destinationName)}</strong><br/><span style="color:#666;font-size:11px;">${escapeHtml(j.operator)}${j.tripGroup ? ` · ${escapeHtml(j.tripGroup)}` : ''}</span></td>
        <td>${escapeHtml(TRANSPORT_MODE_META[j.mode]?.label || j.mode)}</td>
        <td style="text-align:right;">${escapeHtml(formatDistance(j.distanceKm))}</td>
        <td style="text-align:right;font-family:monospace;"><strong>${escapeHtml(formatMoney(j.farePhp, params.currency))}</strong>${j.discountApplied ? '<br/><span style="font-size:10px;color:#555;">20% disc.</span>' : ''}</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Larga Travel Reimbursement Report — ${escapeHtml(params.travelerName)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #141414; margin: 32px; line-height: 1.45; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #141414; padding-bottom: 14px; margin-bottom: 20px; }
    .brand { font-size: 24px; font-weight: 800; letter-spacing: -0.02em; }
    .meta { font-size: 12px; color: #555; font-family: monospace; }
    .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 20px; }
    .box { border: 1px solid #d4d4d0; border-radius: 10px; padding: 10px 12px; }
    .box-label { font-size: 10px; text-transform: uppercase; color: #666; font-weight: 700; }
    .box-val { font-size: 18px; font-weight: 800; font-family: monospace; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th { text-align: left; border-bottom: 1.5px solid #141414; padding: 8px 6px; font-size: 11px; text-transform: uppercase; }
    td { border-bottom: 1px solid #e5e5e0; padding: 8px 6px; vertical-align: top; }
    .proof { margin-top: 22px; padding: 12px; border: 1px dashed #888; border-radius: 8px; font-family: monospace; font-size: 11px; }
    .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 44px; font-size: 12px; }
    .sig-line { border-top: 1px solid #141414; padding-top: 6px; margin-top: 32px; }
    @media print { body { margin: 16px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">LARGA · Travel Expense &amp; Liquidation Report</div>
      <div class="meta">Traveler: ${escapeHtml(params.travelerName)} (${escapeHtml(params.username)}) · Passport: ${escapeHtml(params.passportId)}</div>
    </div>
    <div class="meta" style="text-align:right;">
      Period: ${escapeHtml(params.dateRangeLabel)}<br/>
      Generated: ${new Date().toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })}
    </div>
  </div>

  <div class="summary">
    <div class="box"><div class="box-label">Trips Included</div><div class="box-val">${params.journeys.length}</div></div>
    <div class="box"><div class="box-label">Total Distance</div><div class="box-val">${escapeHtml(formatDistance(totalKm))}</div></div>
    <div class="box"><div class="box-label">20% Discount Saved</div><div class="box-val">${escapeHtml(formatMoney(totalDiscountSaved, params.currency))}</div></div>
    <div class="box"><div class="box-label">Total Reimbursable</div><div class="box-val">${escapeHtml(formatMoney(totalPhp, params.currency))}</div></div>
  </div>

  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Date &amp; Time</th>
        <th>Route &amp; Carrier</th>
        <th>Mode</th>
        <th style="text-align:right;">Distance</th>
        <th style="text-align:right;">Fare</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml || '<tr><td colspan="6" style="text-align:center;padding:20px;color:#666;">No trips in selected range.</td></tr>'}
    </tbody>
  </table>

  <div class="proof">
    <strong>SHA-256 TAMPER-EVIDENT TRAVEL CHAIN AUDIT PROOF</strong><br/>
    Chain Head: ${escapeHtml(params.chainHeadHash || 'LOCAL-GENESIS-CHAIN')}<br/>
    Note: Verifiable via Larga Public Proof Verifier (?verify=...).
  </div>

  <div class="sigs">
    <div><div class="sig-line">Submitted by: ${escapeHtml(params.travelerName)}</div></div>
    <div><div class="sig-line">Approved by (Employer / School Finance)</div></div>
  </div>

  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=900,height=720');
  if (!win) return;
  win.document.open();
  win.document.write(html);
  win.document.close();
}

/**
 * #20 Open Transit Data Importer (GTFS routes.txt CSV or Sakay.ph-style open JSON)
 * Imports open-license transit routes cleanly with source attribution.
 */
export function parseOpenTransitRoutes(
  rawText: string,
  sourceCredit = 'Open GTFS / Sakay.ph Community Feed'
): AvailableRoute[] {
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  // 1. JSON array format
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray((parsed as { routes?: unknown[] }).routes)
        ? (parsed as { routes: unknown[] }).routes
        : [];

      return list
        .map((item, i): AvailableRoute | null => {
          const r = item as Record<string, unknown>;
          const originName = String(r.originName || r.origin || '').trim();
          const destinationName = String(r.destinationName || r.destination || '').trim();
          if (!originName || !destinationName) return null;
          const modeRaw = String(r.mode || 'bus').toLowerCase() as TransportMode;
          return {
            id: `gtfs-${Date.now()}-${i}`,
            originId: String(r.originId || originName.toLowerCase().replace(/\s+/g, '-')),
            originName,
            destinationId: String(
              r.destinationId || destinationName.toLowerCase().replace(/\s+/g, '-')
            ),
            destinationName,
            mode: ['bus', 'jeepney', 'taxi', 'train', 'ferry', 'airplane', 'other'].includes(modeRaw)
              ? modeRaw
              : 'bus',
            operator: `${String(r.operator || r.agency || 'Public Transit')} (${sourceCredit})`,
            scheduleTimes: Array.isArray(r.scheduleTimes)
              ? (r.scheduleTimes as string[])
              : ['06:00', '09:00', '13:00', '17:00'],
            durationText: String(r.durationText || '45m'),
            distanceKm: Number(r.distanceKm) || 15,
            farePhp: Number(r.farePhp) || 25,
            seatsAvailable: 40,
            terminalName: String(r.terminalName || `${originName} Transit Hub`),
          };
        })
        .filter((x): x is AvailableRoute => x !== null);
    } catch {
      return [];
    }
  }

  // 2. Standard GTFS routes.txt CSV (route_id,agency_id,route_short_name,route_long_name,route_type)
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase().replace(/^"|"$/g, ''));
  const idxLong = headers.indexOf('route_long_name');
  const idxShort = headers.indexOf('route_short_name');
  const idxType = headers.indexOf('route_type');

  const out: AvailableRoute[] = [];
  for (let i = 1; i < Math.min(lines.length, 40); i++) {
    const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    const longName = (idxLong >= 0 ? cols[idxLong] : cols[1]) || '';
    const shortName = (idxShort >= 0 ? cols[idxShort] : cols[0]) || 'Transit Route';
    const parts = longName.split(/\s*(?:-|–|->|→|to)\s*/i).filter(Boolean);
    const originName = parts[0] || shortName;
    const destinationName = parts[1] || longName || 'City Center';
    const routeType = idxType >= 0 ? Number(cols[idxType]) : 3;
    const mode: TransportMode =
      routeType === 1 || routeType === 2 ? 'train' : routeType === 4 ? 'ferry' : 'bus';

    out.push({
      id: `gtfs-csv-${Date.now()}-${i}`,
      originId: originName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      originName,
      destinationId: destinationName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      destinationName,
      mode,
      operator: `${shortName} · ${sourceCredit}`,
      scheduleTimes: ['06:00', '08:30', '12:00', '16:30'],
      durationText: '45m',
      distanceKm: 18,
      farePhp: mode === 'train' ? 25 : 30,
      seatsAvailable: 45,
      terminalName: `${originName} Stop`,
    });
  }
  return out;
}
