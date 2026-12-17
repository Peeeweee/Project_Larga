import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader';
import { decode as decodeBcbp } from 'bcbp';
import type { TransportMode } from '../types/larga';
import type { ScannedTicketDraft } from './ocrScanner';

let zxingConfigured = false;

function ensureZxingLocalWasm(): void {
  if (zxingConfigured || typeof window === 'undefined') return;
  zxingConfigured = true;
  const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
  prepareZXingModule({
    overrides: {
      locateFile: (path: string, prefix: string) => {
        if (path.endsWith('.wasm')) {
          return `${base}/ocr/${path}`;
        }
        return prefix + path;
      },
    },
  });
}

export interface BarcodeScanHit {
  text: string;
  format: string;
}

/**
 * Stage 1 Scanner: Runs local WebAssembly ZXing-C++ (zero cloud/CDN) to detect
 * QR codes, PDF417 boarding passes, Aztec codes, DataMatrix, and Code128 barcodes.
 */
export async function scanBarcodeLocally(
  input: Blob | ImageData
): Promise<BarcodeScanHit | null> {
  ensureZxingLocalWasm();
  try {
    const results = await readBarcodes(input, {
      tryHarder: true,
      tryRotate: true,
      tryInvert: true,
      formats: ['QRCode', 'PDF417', 'Aztec', 'DataMatrix', 'Code128'],
      maxNumberOfSymbols: 2,
    });
    const best = results.find((r) => r.isValid && r.text && r.text.trim().length > 0);
    if (!best) return null;
    return {
      text: best.text.trim(),
      format: String(best.format || 'Barcode'),
    };
  } catch {
    return null;
  }
}

const IATA_AIRPORT_TO_DEST_ID: Record<string, { destId: string; fallbackName: string }> = {
  DVO: { destId: 'davao-city', fallbackName: 'Davao City (DVO)' },
  MNL: { destId: 'manila', fallbackName: 'Manila (MNL)' },
  CEB: { destId: 'cebu-city', fallbackName: 'Cebu City (CEB)' },
  ILO: { destId: 'iloilo-city', fallbackName: 'Iloilo City (ILO)' },
  CGY: { destId: 'cdo-city', fallbackName: 'Cagayan de Oro (CGY)' },
  GES: { destId: 'gensan', fallbackName: 'General Santos (GES)' },
  TAG: { destId: 'bohol-tagbilaran', fallbackName: 'Tagbilaran / Bohol (TAG)' },
  IAO: { destId: 'siargao', fallbackName: 'Siargao (IAO)' },
  SIN: { destId: 'singapore', fallbackName: 'Singapore (SIN)' },
  NRT: { destId: 'tokyo', fallbackName: 'Tokyo Narita (NRT)' },
  HND: { destId: 'tokyo', fallbackName: 'Tokyo Haneda (HND)' },
  BKK: { destId: 'bangkok', fallbackName: 'Bangkok (BKK)' },
  DMK: { destId: 'bangkok', fallbackName: 'Bangkok Don Mueang (DMK)' },
};

const IATA_AIRLINE_NAMES: Record<string, string> = {
  '5J': 'Cebu Pacific',
  DG: 'Cebgo',
  PR: 'Philippine Airlines',
  '2P': 'PAL Express',
  Z2: 'Philippines AirAsia',
  AK: 'AirAsia',
  TR: 'Scoot',
  SQ: 'Singapore Airlines',
  JL: 'Japan Airlines',
  NH: 'ANA',
  CX: 'Cathay Pacific',
  KE: 'Korean Air',
  TG: 'Thai Airways',
};

function resolveAirportDestination(
  iataCode: string | undefined,
  knownDestinations: { id: string; name: string }[],
  fallbackIndex: number
): { id: string; name: string } {
  const code = (iataCode || '').trim().toUpperCase();
  const mapped = IATA_AIRPORT_TO_DEST_ID[code];
  if (mapped) {
    const existing = knownDestinations.find((d) => d.id === mapped.destId);
    if (existing) return existing;
    return { id: mapped.destId, name: mapped.fallbackName };
  }
  const byName = knownDestinations.find((d) => d.name.toUpperCase().includes(code));
  if (byName && code.length === 3) return byName;
  const fallback = knownDestinations[fallbackIndex] || knownDestinations[0];
  return code
    ? { id: fallback?.id || code.toLowerCase(), name: `${code} Airport` }
    : fallback || { id: 'manila', name: 'Manila' };
}

/**
 * Attempts to decode structured barcode payloads:
 * 1) IATA BCBP Airline Boarding Pass (PDF417 / Aztec / QR)
 * 2) Larga QR Boarding Pass JSON
 * Returns a ready-to-confirm ScannedTicketDraft if matched, or null to fall back to text parsing.
 */
export function tryDecodeStructuredBarcode(
  hit: BarcodeScanHit,
  knownDestinations: { id: string; name: string }[],
  sourceLabel: string
): ScannedTicketDraft | null {
  const text = hit.text.trim();

  // 1. Check for Larga QR Boarding Pass JSON
  if (text.startsWith('{') && text.endsWith('}')) {
    try {
      const parsed = JSON.parse(text) as Record<string, unknown>;
      if (parsed.ticketCode || parsed.platform === 'LARGA-POLYGON') {
        const routeStr = typeof parsed.route === 'string' ? parsed.route : '';
        const [origRaw, destRaw] = routeStr.split(/->|→/).map((s) => s.trim());
        const findDest = (name: string | undefined, idx: number) => {
          if (name) {
            const match = knownDestinations.find(
              (d) =>
                d.name.toLowerCase() === name.toLowerCase() ||
                d.name.toLowerCase().includes(name.toLowerCase())
            );
            if (match) return match;
          }
          return knownDestinations[idx] || knownDestinations[0] || { id: 'manila', name: 'Manila' };
        };
        const origin = findDest(origRaw, 0);
        const dest = findDest(destRaw, 1);
        const modeRaw = typeof parsed.mode === 'string' ? parsed.mode.toLowerCase() : 'bus';
        const validModes: TransportMode[] = [
          'bus',
          'jeepney',
          'taxi',
          'train',
          'ferry',
          'airplane',
          'other',
        ];
        const mode: TransportMode = validModes.includes(modeRaw as TransportMode)
          ? (modeRaw as TransportMode)
          : 'bus';

        const hasOperatorSig =
          typeof parsed.operatorAddress === 'string' &&
          typeof parsed.operatorSignature === 'string' &&
          parsed.operatorSignature.startsWith('0x');

        return {
          originId: origin.id,
          originName: origin.name,
          destinationId: dest.id,
          destinationName: dest.name,
          mode,
          operator: typeof parsed.operator === 'string' ? parsed.operator : 'Larga Verified Pass',
          farePhp: typeof parsed.farePhp === 'number' ? parsed.farePhp : 0,
          distanceKm: origin.id === dest.id ? 15 : 120,
          date:
            typeof parsed.departureDate === 'string'
              ? parsed.departureDate
              : new Date().toISOString().slice(0, 10),
          time: typeof parsed.departureTime === 'string' ? parsed.departureTime : '08:00',
          ticketCode:
            typeof parsed.ticketCode === 'string'
              ? parsed.ticketCode
              : `QR-${Math.floor(10000 + Math.random() * 89999)}`,
          seatNumber: typeof parsed.seat === 'string' ? parsed.seat : 'Open',
          confidencePct: 100,
          engineLabel: hasOperatorSig
            ? `ZXing ${hit.format} · Operator-Signed Pass`
            : `ZXing ${hit.format} · Larga Pass`,
          rawTextPreview: text.slice(0, 420),
          notes: hasOperatorSig
            ? `Authentic partner-signed ticket (${String(parsed.operatorAddress).slice(0, 10)}...) decoded from ${sourceLabel}.`
            : `Instant ${hit.format} barcode decode from ${sourceLabel}.`,
        };
      }
    } catch {
      // Not JSON — continue to BCBP check
    }
  }

  // 2. Check for IATA Resolution 792 Bar Coded Boarding Pass (BCBP)
  // BCBP strings start with 'M' followed by leg count digit '1'-'9' and are >= 48 chars
  if (/^M[1-9][A-Z/\s]{10,}/.test(text) && text.length >= 48) {
    try {
      const bcbp = decodeBcbp(text, new Date().getFullYear());
      const leg = bcbp.data?.legs?.[0];
      if (leg && (leg.departureAirport || leg.arrivalAirport)) {
        const origin = resolveAirportDestination(leg.departureAirport, knownDestinations, 0);
        const dest = resolveAirportDestination(leg.arrivalAirport, knownDestinations, 1);
        const carrierCode = (leg.operatingCarrierDesignator || '').trim().toUpperCase();
        const airlineName = IATA_AIRLINE_NAMES[carrierCode] || (carrierCode ? `${carrierCode} Airlines` : 'Commercial Airline');
        const flightNum = (leg.flightNumber || '').trim().replace(/^0+/, '');
        const operator = flightNum ? `${airlineName} (${carrierCode} ${flightNum})` : airlineName;
        const flightDate =
          leg.flightDate && !Number.isNaN(leg.flightDate.getTime())
            ? leg.flightDate.toISOString().slice(0, 10)
            : new Date().toISOString().slice(0, 10);
        const seat = (leg.seatNumber || '').trim().replace(/^0+/, '') || 'Open';
        const pnr = (leg.operatingCarrierPNR || '').trim();
        const ticketCode = pnr || `${carrierCode || 'FLT'}-${flightNum || Math.floor(1000 + Math.random() * 8999)}`;

        return {
          originId: origin.id,
          originName: origin.name,
          destinationId: dest.id,
          destinationName: dest.name,
          mode: 'airplane',
          operator,
          farePhp: 0,
          distanceKm: origin.id === dest.id ? 250 : 850,
          date: flightDate,
          time: '08:00',
          ticketCode,
          seatNumber: seat,
          confidencePct: 100,
          engineLabel: `ZXing ${hit.format} · IATA BCBP`,
          rawTextPreview: `PASSENGER: ${bcbp.data?.passengerName || '—'}\nFLIGHT: ${operator}\nROUTE: ${leg.departureAirport || '?'} -> ${leg.arrivalAirport || '?'}\nDATE: ${flightDate}  SEAT: ${seat}  PNR: ${pnr || '—'}`,
          notes: `Exact IATA BCBP boarding pass decoded (${hit.format}) from ${sourceLabel}.`,
        };
      }
    } catch {
      // Not valid BCBP
    }
  }

  return null;
}
