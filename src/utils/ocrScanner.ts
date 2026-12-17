import Tesseract from 'tesseract.js';
import type { TransportMode } from '../types/larga';
import {
  scanBarcodeLocally,
  tryDecodeStructuredBarcode,
  type BarcodeScanHit,
} from './barcodeScanner';

export interface ScannedTicketDraft {
  originId: string;
  originName: string;
  destinationId: string;
  destinationName: string;
  mode: TransportMode;
  operator: string;
  farePhp: number;
  distanceKm: number;
  date: string;
  time: string;
  ticketCode: string;
  seatNumber: string;
  confidencePct: number;
  engineLabel: string;
  rawTextPreview: string;
  notes: string;
}

export type LocalScanOutcome =
  | { isTicket: true; draft: ScannedTicketDraft }
  | {
      isTicket: false;
      reason: string;
      rawTextPreview: string;
      ocrConfidencePct: number;
    };

export interface SampleOfficialTicket {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  draft: ScannedTicketDraft;
}

export const SAMPLE_OFFICIAL_TICKETS: SampleOfficialTicket[] = [
  {
    id: 'sample-bachelor',
    title: 'Bachelor Express Bus Ticket',
    subtitle: 'Davao City → Mati City · Aircon Express · ₱360',
    badge: 'Bus Stub',
    draft: {
      originId: 'davao-city',
      originName: 'Davao City',
      destinationId: 'mati-city',
      destinationName: 'Mati City',
      mode: 'bus',
      operator: 'Bachelor Express Aircon',
      farePhp: 360,
      distanceKm: 165,
      date: '2026-12-07',
      time: '06:15',
      ticketCode: 'BE-849201',
      seatNumber: '12B',
      confidencePct: 98,
      engineLabel: 'Sample Ticket',
      rawTextPreview:
        'BACHELOR EXPRESS INC. | ECOLAND TERMINAL\nROUTE: DAVAO - MATI (AIRCON)\nBUS #4108  SEAT: 12B  DATE: 12/07/2026 06:15\nREGULAR FARE: PHP 360.00  OR# BE-849201',
      notes: 'Sample Bachelor Express thermal bus ticket.',
    },
  },
  {
    id: 'sample-oceanjet',
    title: 'OceanJet Fast Ferry Ticket',
    subtitle: 'Cebu City → Tagbilaran (Bohol) · Tourist Class · ₱800',
    badge: 'Ferry',
    draft: {
      originId: 'cebu-city',
      originName: 'Cebu City',
      destinationId: 'bohol-tagbilaran',
      destinationName: 'Tagbilaran (Bohol)',
      mode: 'ferry',
      operator: 'OceanJet Fast Craft',
      farePhp: 800,
      distanceKm: 75,
      date: '2026-12-07',
      time: '08:00',
      ticketCode: 'OJ-221940',
      seatNumber: 'T-19',
      confidencePct: 97,
      engineLabel: 'Sample Ticket',
      rawTextPreview:
        'OCEAN FAST FERRIES CORP. (OCEANJET)\nPIER 1 CEBU -> TAGBILARAN PORT\nVESSEL: OJ-88  CLASS: TOURIST  SEAT: T-19\nDEPART: 08:00 AM  TOTAL FARE: PHP 800.00',
      notes: 'Sample OceanJet boarding coupon.',
    },
  },
  {
    id: 'sample-cebupac',
    title: 'Cebu Pacific Boarding Pass',
    subtitle: 'Davao City (DVO) → Manila (MNL) · Flight 5J 962 · ₱3,420',
    badge: 'Flight',
    draft: {
      originId: 'davao-city',
      originName: 'Davao City',
      destinationId: 'manila',
      destinationName: 'Manila',
      mode: 'airplane',
      operator: 'Cebu Pacific (5J 962)',
      farePhp: 3420,
      distanceKm: 970,
      date: '2026-12-07',
      time: '10:40',
      ticketCode: '5J-962-K8P',
      seatNumber: '14A',
      confidencePct: 99,
      engineLabel: 'Sample Ticket',
      rawTextPreview:
        'CEBU PACIFIC AIR | BOARDING PASS\nFROM: DAVAO (DVO)  TO: MANILA (MNL)\nFLIGHT: 5J 962  SEAT: 14A  BOARDING: 10:00\nFARE PAID: PHP 3,420.00  REF: 5J-962-K8P',
      notes: 'Sample Cebu Pacific boarding pass.',
    },
  },
  {
    id: 'sample-mrt',
    title: 'MRT-3 Single Journey Receipt',
    subtitle: 'Manila → Quezon City · Urban Rail · ₱28',
    badge: 'Train',
    draft: {
      originId: 'manila',
      originName: 'Manila',
      destinationId: 'quezon-city',
      destinationName: 'Quezon City',
      mode: 'train',
      operator: 'MRT-3 Line',
      farePhp: 28,
      distanceKm: 13.5,
      date: '2026-12-07',
      time: '17:20',
      ticketCode: 'MRT3-50812',
      seatNumber: 'Open',
      confidencePct: 96,
      engineLabel: 'Sample Ticket',
      rawTextPreview:
        'DOTr MRT-3 OFFICIAL RECEIPT\nTAFT AVE -> NORTH AVE (QUEZON CITY)\nSINGLE JOURNEY TICKET  FARE: PHP 28.00\nTXN: MRT3-50812  12/07/2026 17:20',
      notes: 'Sample MRT-3 ticket receipt.',
    },
  },
];

/**
 * Computes Otsu's optimal global threshold (0-255) from a grayscale histogram
 * to cleanly separate faded thermal ink from uneven lighting / paper background.
 */
function computeOtsuThreshold(histogram: Uint32Array, totalPixels: number): number {
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * histogram[i];

  let sumB = 0;
  let wB = 0;
  let maxVariance = -1;
  let threshold = 128;

  for (let t = 0; t < 256; t++) {
    wB += histogram[t];
    if (wB === 0) continue;
    const wF = totalPixels - wB;
    if (wF === 0) break;

    sumB += t * histogram[t];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const variance = wB * wF * (mB - mF) * (mB - mF);
    if (variance > maxVariance) {
      maxVariance = variance;
      threshold = t;
    }
  }
  return threshold;
}

/**
 * Preprocesses the uploaded image on an offscreen canvas.
 * - 'contrast': grayscale + gentle contrast stretch (best for clean receipts/screenshots)
 * - 'binarized': Otsu adaptive black/white threshold (best for faded thermal paper & shadows)
 */
async function preprocessImageForOcr(
  file: File,
  mode: 'contrast' | 'binarized' = 'contrast'
): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file);
  const scale = bitmap.width < 1100 ? Math.min(2, 1300 / bitmap.width) : 1;
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    return canvas;
  }

  ctx.drawImage(bitmap, 0, 0, width, height);
  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;

  if (mode === 'contrast') {
    const contrast = 1.28;
    for (let i = 0; i < d.length; i += 4) {
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const adj = Math.max(0, Math.min(255, (lum - 128) * contrast + 128));
      d[i] = adj;
      d[i + 1] = adj;
      d[i + 2] = adj;
    }
  } else {
    const totalPixels = width * height;
    const gray = new Uint8Array(totalPixels);
    const hist = new Uint32Array(256);
    for (let p = 0, i = 0; p < totalPixels; p++, i += 4) {
      const lum = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
      gray[p] = lum;
      hist[lum]++;
    }
    const threshold = computeOtsuThreshold(hist, totalPixels);
    for (let p = 0, i = 0; p < totalPixels; p++, i += 4) {
      const bw = gray[p] < threshold ? 0 : 255;
      d[i] = bw;
      d[i + 1] = bw;
      d[i + 2] = bw;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  bitmap.close();
  return canvas;
}

const KNOWN_OPERATORS: { keyword: string; label: string; mode: TransportMode }[] = [
  { keyword: 'bachelor', label: 'Bachelor Express', mode: 'bus' },
  { keyword: 'rural transit', label: 'Rural Transit Mindanao', mode: 'bus' },
  { keyword: 'ceres', label: 'Ceres Liner', mode: 'bus' },
  { keyword: 'victory liner', label: 'Victory Liner', mode: 'bus' },
  { keyword: 'yellow bus', label: 'Yellow Bus Line', mode: 'bus' },
  { keyword: 'mindanao star', label: 'Mindanao Star', mode: 'bus' },
  { keyword: 'davao metro', label: 'Davao Metro Shuttle', mode: 'bus' },
  { keyword: 'genesis', label: 'Genesis Transport', mode: 'bus' },
  { keyword: 'joybus', label: 'JoyBus Executive', mode: 'bus' },
  { keyword: 'oceanjet', label: 'OceanJet Fast Craft', mode: 'ferry' },
  { keyword: 'ocean fast', label: 'OceanJet Fast Craft', mode: 'ferry' },
  { keyword: '2go', label: '2GO Travel Ferry', mode: 'ferry' },
  { keyword: 'supercat', label: 'SuperCat Fast Ferry', mode: 'ferry' },
  { keyword: 'cokaliong', label: 'Cokaliong Shipping', mode: 'ferry' },
  { keyword: 'island city', label: 'Island City Express RORO', mode: 'ferry' },
  { keyword: 'cebu pacific', label: 'Cebu Pacific', mode: 'airplane' },
  { keyword: 'cebgo', label: 'Cebgo', mode: 'airplane' },
  { keyword: 'philippine airlines', label: 'Philippine Airlines', mode: 'airplane' },
  { keyword: 'airasia', label: 'AirAsia', mode: 'airplane' },
  { keyword: 'scoot', label: 'Scoot', mode: 'airplane' },
  { keyword: 'mrt-3', label: 'MRT-3 Line', mode: 'train' },
  { keyword: 'mrt 3', label: 'MRT-3 Line', mode: 'train' },
  { keyword: 'lrt-1', label: 'LRT-1 Line', mode: 'train' },
  { keyword: 'lrt-2', label: 'LRT-2 Line', mode: 'train' },
  { keyword: 'pnr', label: 'Philippine National Railways', mode: 'train' },
  { keyword: 'grab', label: 'GrabCar / Taxi', mode: 'taxi' },
  { keyword: 'jeepney', label: 'Public Utility Jeepney', mode: 'jeepney' },
];

const TICKET_KEYWORDS = [
  'boarding pass',
  'bus ticket',
  'ferry ticket',
  'train ticket',
  'single journey',
  'official receipt',
  'fare',
  'passenger',
  'terminal',
  'seat',
  'flight',
  'vessel',
  'pier',
  'voyage',
  'departure',
  'boarding',
  'route',
  'aircon',
  'regular fare',
  'student fare',
  'origin',
  'destination',
  'gate',
  'bus #',
  'bus no',
  'or#',
  'or no',
  'ticket no',
  'ticket #',
  'ecoland',
];

const CITY_ALIASES: { alias: string; destId: string }[] = [
  { alias: 'davao', destId: 'davao-city' },
  { alias: 'dvo', destId: 'davao-city' },
  { alias: 'tagum', destId: 'tagum-city' },
  { alias: 'panabo', destId: 'panabo-city' },
  { alias: 'mati', destId: 'mati-city' },
  { alias: 'general santos', destId: 'gensan' },
  { alias: 'gensan', destId: 'gensan' },
  { alias: 'cagayan de oro', destId: 'cdo-city' },
  { alias: 'cdo', destId: 'cdo-city' },
  { alias: 'cebu', destId: 'cebu-city' },
  { alias: 'ceb', destId: 'cebu-city' },
  { alias: 'manila', destId: 'manila' },
  { alias: 'mnl', destId: 'manila' },
  { alias: 'naia', destId: 'manila' },
  { alias: 'quezon', destId: 'quezon-city' },
  { alias: 'cubao', destId: 'quezon-city' },
  { alias: 'iloilo', destId: 'iloilo-city' },
  { alias: 'ilo', destId: 'iloilo-city' },
  { alias: 'cgy', destId: 'cdo-city' },
  { alias: 'ges', destId: 'gensan' },
  { alias: 'samal', destId: 'samal-island' },
  { alias: 'siargao', destId: 'siargao' },
  { alias: 'iao', destId: 'siargao' },
  { alias: 'bohol', destId: 'bohol-tagbilaran' },
  { alias: 'tagbilaran', destId: 'bohol-tagbilaran' },
  { alias: 'panglao', destId: 'bohol-tagbilaran' },
  { alias: 'tag', destId: 'bohol-tagbilaran' },
  { alias: 'baguio', destId: 'baguio-city' },
  { alias: 'singapore', destId: 'singapore' },
  { alias: 'changi', destId: 'singapore' },
  { alias: 'sin', destId: 'singapore' },
  { alias: 'tokyo', destId: 'tokyo' },
  { alias: 'narita', destId: 'tokyo' },
  { alias: 'haneda', destId: 'tokyo' },
  { alias: 'nrt', destId: 'tokyo' },
  { alias: 'hnd', destId: 'tokyo' },
  { alias: 'bangkok', destId: 'bangkok' },
  { alias: 'bkk', destId: 'bangkok' },
];

function parseExtractedTicketText(
  rawText: string,
  ocrConfidencePct: number,
  knownDestinations: { id: string; name: string }[],
  fileName: string
): LocalScanOutcome {
  const cleaned = rawText.replace(/\r/g, '').trim();
  const lower = cleaned.toLowerCase();

  // 1. Score whether this image actually looks like a transport ticket
  let ticketScore = 0;
  const matchedKeywords: string[] = [];

  const matchedOperator = KNOWN_OPERATORS.find((op) => lower.includes(op.keyword));
  if (matchedOperator) {
    ticketScore += 4;
  }

  for (const kw of TICKET_KEYWORDS) {
    const regex = new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i');
    if (regex.test(lower)) {
      ticketScore += kw.includes(' ') ? 2.5 : 1.5;
      matchedKeywords.push(kw);
    }
  }

  // Fare / currency pattern check (e.g. PHP 360, ₱140, FARE: 85.00)
  const fareMatch =
    cleaned.match(/(?:php|₱|fare|total|amount|paid)\s*[:.]?\s*(?:php|₱|p)?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)/i) ||
    cleaned.match(/₱\s*(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?)/);
  if (fareMatch) {
    ticketScore += 2;
  }

  // Raw GPS coordinates pattern check (e.g. 7.0731, 125.6128 from ride-hailing or dropped pins)
  const gpsMatch = cleaned.match(/(-?\d{1,2}\.\d{3,6})\s*[,°\s]+\s*(-?\d{1,3}\.\d{3,6})/);
  if (gpsMatch) {
    const lat = parseFloat(gpsMatch[1]);
    const lng = parseFloat(gpsMatch[2]);
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      ticketScore += 4;
      matchedKeywords.push(`GPS ${lat.toFixed(4)}, ${lng.toFixed(4)}`);
    }
  }

  // City mentions in order of appearance
  const cityHits: { index: number; destId: string }[] = [];
  for (const entry of CITY_ALIASES) {
    const idx = lower.search(new RegExp(`\\b${entry.alias}\\b`, 'i'));
    if (idx !== -1 && !cityHits.some((h) => h.destId === entry.destId)) {
      cityHits.push({ index: idx, destId: entry.destId });
    }
  }
  cityHits.sort((a, b) => a.index - b.index);
  if (cityHits.length >= 2) ticketScore += 2.5;
  else if (cityHits.length === 1) ticketScore += 1;

  // Reject clearly non-ticket images (books, diagrams, selfies, screenshots)
  const hasRealText = cleaned.length >= 12;
  if (!hasRealText || ticketScore < 3.5) {
    return {
      isTicket: false,
      reason: !hasRealText
        ? 'No readable ticket text was found in this image. Try a clearer, well-lit photo of the ticket.'
        : 'This image does not appear to be an official transport ticket (no transit carrier, fare, route, or ticket receipt fields detected).',
      rawTextPreview: cleaned.slice(0, 320) || '(no text detected)',
      ocrConfidencePct,
    };
  }

  // 2. Extract real fields from the OCR text
  const today = new Date().toISOString().slice(0, 10);

  // Mode detection
  let mode: TransportMode = matchedOperator?.mode || 'bus';
  if (!matchedOperator) {
    if (/\b(flight|boarding pass|gate|airlines|airport)\b/i.test(lower)) mode = 'airplane';
    else if (/\b(ferry|vessel|pier|port|roro|voyage)\b/i.test(lower)) mode = 'ferry';
    else if (/\b(mrt|lrt|train|rail|station)\b/i.test(lower)) mode = 'train';
    else if (/\b(taxi|meter|flagdown|grab)\b/i.test(lower)) mode = 'taxi';
    else if (/\b(jeepney|puj)\b/i.test(lower)) mode = 'jeepney';
  }

  // Origin & Destination
  const destById = new Map(knownDestinations.map((d) => [d.id, d]));
  const originDest =
    (cityHits[0] && destById.get(cityHits[0].destId)) || knownDestinations[0];
  const targetDest =
    (cityHits[1] && destById.get(cityHits[1].destId)) ||
    (cityHits[0] && destById.get(cityHits[0].destId)) ||
    knownDestinations[1] ||
    knownDestinations[0];

  // Fare
  const parsedFare = fareMatch ? Number(fareMatch[1].replace(/,/g, '')) : 0;

  // Date
  let date = today;
  const isoDate = cleaned.match(/\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/);
  const mdyDate = cleaned.match(/\b(\d{1,2})[-/](\d{1,2})[-/](20\d{2})\b/);
  if (isoDate) {
    date = `${isoDate[1]}-${isoDate[2].padStart(2, '0')}-${isoDate[3].padStart(2, '0')}`;
  } else if (mdyDate) {
    date = `${mdyDate[3]}-${mdyDate[1].padStart(2, '0')}-${mdyDate[2].padStart(2, '0')}`;
  }

  // Time
  const timeMatch = cleaned.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  const time = timeMatch ? `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}` : '08:00';

  // Ticket / Receipt Code
  const codeMatch = cleaned.match(
    /(?:or#|or\s*no\.?|ticket\s*#?|ref\.?|txn|no\.?)\s*[:.]?\s*([A-Z0-9-]{4,16})/i
  );
  const ticketCode = codeMatch
    ? codeMatch[1].toUpperCase()
    : `OCR-${Math.floor(10000 + Math.random() * 89999)}`;

  // Seat
  const seatMatch = cleaned.match(/\bseat\s*[:#]?\s*([A-Z0-9-]{1,5})\b/i);
  const seatNumber = seatMatch ? seatMatch[1].toUpperCase() : 'Open';

  // Operator fallback: first non-empty uppercase-ish line
  const firstLine =
    cleaned
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l.length >= 4 && l.length <= 42) || 'Official Transit Carrier';
  const operator = matchedOperator ? matchedOperator.label : firstLine;

  return {
    isTicket: true,
    draft: {
      originId: originDest.id,
      originName: originDest.name,
      destinationId: targetDest.id,
      destinationName: targetDest.name,
      mode,
      operator,
      farePhp: Number.isFinite(parsedFare) ? parsedFare : 0,
      distanceKm: originDest.id === targetDest.id ? 12 : 85,
      date,
      time,
      ticketCode,
      seatNumber,
      confidencePct: Math.min(99, Math.max(50, Math.round(ocrConfidencePct))),
      engineLabel: 'Larga Ticket Scanner',
      rawTextPreview: cleaned.slice(0, 420),
      notes: `Scanned from ${fileName} (${matchedKeywords.slice(0, 3).join(', ') || 'ticket'}).`,
    },
  };
}

let sharedWorkerPromise: Promise<Tesseract.Worker> | null = null;

function getEmbeddedOcrBasePath(): string {
  const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
  return `${base}/ocr`;
}

async function getEmbeddedWorker(
  onProgress?: (status: string, progressPct: number) => void
): Promise<Tesseract.Worker> {
  if (!sharedWorkerPromise) {
    const ocrBase = getEmbeddedOcrBasePath();
    sharedWorkerPromise = Tesseract.createWorker('eng', 1, {
      workerPath: `${ocrBase}/worker.min.js`,
      corePath: ocrBase,
      langPath: ocrBase,
      gzip: true,
      logger: (m) => {
        if (m.status === 'loading tesseract core' || m.status === 'loading language traineddata') {
          onProgress?.('Preparing ticket scanner...', Math.round(15 + (m.progress || 0) * 35));
        } else if (m.status === 'recognizing text') {
          onProgress?.('Reading ticket text...', Math.round(50 + (m.progress || 0) * 48));
        }
      },
    }).catch((err) => {
      sharedWorkerPromise = null;
      throw err;
    });
  }
  return sharedWorkerPromise;
}

/**
 * Converts a decoded barcode hit (from file upload or live camera viewfinder)
 * into a LocalScanOutcome: checks structured IATA BCBP / Larga QR first, then falls back
 * to parsing the clean barcode text as a ticket receipt.
 */
export function decodeBarcodeHitToOutcome(
  hit: BarcodeScanHit,
  knownDestinations: { id: string; name: string }[],
  sourceLabel: string
): LocalScanOutcome {
  const structured = tryDecodeStructuredBarcode(hit, knownDestinations, sourceLabel);
  if (structured) {
    return { isTicket: true, draft: structured };
  }
  const parsed = parseExtractedTicketText(hit.text, 98, knownDestinations, sourceLabel);
  if (parsed.isTicket) {
    return {
      isTicket: true,
      draft: {
        ...parsed.draft,
        engineLabel: `ZXing ${hit.format} Barcode`,
      },
    };
  }
  return parsed;
}

/**
 * 2-Stage 100% On-Device Ticket Scanner (zero cloud AI, zero API keys, offline-ready):
 * - Stage 1: Local ZXing-WASM barcode/QR/PDF417/Aztec + IATA BCBP boarding pass decoder.
 * - Stage 2: Embedded dual-pass local OCR (grayscale contrast + Otsu thermal binarization).
 */
export async function scanTicketImageLocally(
  file: File,
  knownDestinations: { id: string; name: string }[],
  onProgress?: (status: string, progressPct: number) => void
): Promise<LocalScanOutcome> {
  // Stage 1: Instant barcode / QR / PDF417 boarding pass check
  onProgress?.('Checking for QR / boarding pass barcode...', 10);
  const barcodeHit = await scanBarcodeLocally(file);
  if (barcodeHit) {
    const barcodeOutcome = decodeBarcodeHitToOutcome(barcodeHit, knownDestinations, file.name);
    if (barcodeOutcome.isTicket) {
      onProgress?.('Barcode decoded!', 100);
      return barcodeOutcome;
    }
  }

  // Stage 2 (Pass 1): Grayscale contrast-enhanced OCR
  onProgress?.('Enhancing ticket photo...', 18);
  const contrastCanvas = await preprocessImageForOcr(file, 'contrast');

  onProgress?.('Preparing local OCR engine...', 30);
  const worker = await getEmbeddedWorker(onProgress);

  onProgress?.('Reading ticket text (Pass 1)...', 52);
  const pass1 = await worker.recognize(contrastCanvas);
  const pass1Text = pass1.data.text || '';
  const pass1Conf = pass1.data.confidence || 0;
  const pass1Outcome = parseExtractedTicketText(pass1Text, pass1Conf, knownDestinations, file.name);

  if (pass1Outcome.isTicket && pass1Conf >= 65) {
    onProgress?.('Checking ticket details...', 98);
    return pass1Outcome;
  }

  // Stage 2 (Pass 2): Otsu adaptive binarization for faded thermal paper / low-light photos
  onProgress?.('Running thermal-paper enhancement (Pass 2)...', 72);
  const binarizedCanvas = await preprocessImageForOcr(file, 'binarized');
  const pass2 = await worker.recognize(binarizedCanvas);
  const pass2Text = pass2.data.text || '';
  const pass2Conf = pass2.data.confidence || 0;
  const pass2Outcome = parseExtractedTicketText(pass2Text, pass2Conf, knownDestinations, file.name);
  onProgress?.('Checking ticket details...', 98);

  if (pass2Outcome.isTicket && (!pass1Outcome.isTicket || pass2Conf > pass1Conf)) {
    return {
      isTicket: true,
      draft: {
        ...pass2Outcome.draft,
        engineLabel: 'Larga Local OCR (Thermal Pass)',
      },
    };
  }

  return pass1Outcome.isTicket ? pass1Outcome : pass2Outcome;
}
