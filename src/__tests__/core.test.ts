import { describe, expect, it } from 'vitest';
import { appendChainedBlock, createGenesisBlock, verifyLedgerIntegrity } from '../utils/blockchain';
import { checkLtfrbFare, parseOpenTransitRoutes } from '../utils/commuterTools';
import {
  roundToCityLevel,
  sanitizeDestinationsForSharing,
  sanitizeJourneysForSharing,
} from '../utils/privacy';
import { computeRouteRegulars, evaluateByaheBingo } from '../utils/engagement';
import { tryDecodeStructuredBarcode } from '../utils/barcodeScanner';
import { createInitialState } from '../data/seedData';
import type { Journey } from '../types/larga';

describe('Larga Cryptographic SHA-256 Ledger', () => {
  it('chains blocks cleanly and catches silent tampering', async () => {
    const owner = '0x1234567890abcdef1234567890abcdef12345678';
    const genesis = await createGenesisBlock(owner);
    const chain1 = await appendChainedBlock([genesis], {
      eventType: 'TICKET_ISSUED',
      summary: 'Ticket LRG-2026-1001 · Davao -> Tagum',
      payload: 'LRG-2026-1001|PHP140',
      ownerAddress: owner,
    });
    const chain2 = await appendChainedBlock(chain1, {
      eventType: 'VISIT_CONFIRMED',
      summary: 'Visit confirmed · Tagum City',
      payload: 'tagum-city',
      ownerAddress: owner,
    });

    const validReport = await verifyLedgerIntegrity(chain2);
    expect(validReport.valid).toBe(true);
    expect(validReport.verifiedBlocks).toBe(3);

    // Silently tamper with block #1 payload (simulating inflated fare)
    const tampered = [chain2[0], { ...chain2[1], payload: 'LRG-2026-1001|PHP9999' }, chain2[2]];
    const tamperReport = await verifyLedgerIntegrity(tampered);
    expect(tamperReport.valid).toBe(false);
    expect(tamperReport.brokenAtIndex).toBe(1);
  });
});

describe('PH Commuter Tools: LTFRB Fare Checker & GTFS Importer', () => {
  it('flags fair fares and overcharges with 20% discount support', () => {
    const fairPuj = checkLtfrbFare('jeepney', 4, 13, false);
    expect(fairPuj.status).toBe('fair');

    const overchargedPuj = checkLtfrbFare('jeepney', 4, 45, false);
    expect(overchargedPuj.status).toBe('high');

    const discountedBus = checkLtfrbFare('bus', 10, 22, true);
    expect(discountedBus.discountedExpectedPhp).toBeLessThan(discountedBus.expectedPhp);
  });

  it('imports GTFS routes.txt CSV cleanly', () => {
    const csv = `route_id,agency_id,route_short_name,route_long_name,route_type\nR1,MRT,MRT-3,Taft Avenue - North Avenue,1\nR2,BUS,EDSA Carousel,PITX - Monumento,3`;
    const routes = parseOpenTransitRoutes(csv, 'Sakay.ph Open GTFS');
    expect(routes.length).toBe(2);
    expect(routes[0].mode).toBe('train');
    expect(routes[1].mode).toBe('bus');
  });
});

describe('Privacy Guardrails (Phase 7)', () => {
  it('rounds coordinates to city level, masks hidden zones, and delays ongoing trips', () => {
    const rounded = roundToCityLevel(7.073145, 125.612891);
    expect(rounded.lat).toBe(7.1);
    expect(rounded.lng).toBe(125.6);

    const state = createInitialState();
    const masked = sanitizeDestinationsForSharing(state.destinations, {
      ...state.settings.privacy,
      cityLevelRounding: true,
      hiddenZones: ['Davao'],
    });
    expect(masked.some((d) => d.name.toLowerCase().includes('davao'))).toBe(false);

    const sampleJourneys: Journey[] = [
      { ...state.journeys[0], id: 'j-done', status: 'completed', originName: 'Cebu', destinationName: 'Bohol', notes: '' },
      { ...state.journeys[0], id: 'j-live', status: 'ongoing', originName: 'Cebu', destinationName: 'Bohol', notes: '' },
      { ...state.journeys[0], id: 'j-home', status: 'completed', originName: 'Home Street', destinationName: 'Office', notes: '' },
    ];
    const safe = sanitizeJourneysForSharing(sampleJourneys, {
      ...state.settings.privacy,
      delaySharingUntilCompleted: true,
      hiddenZones: ['Home'],
    });
    expect(safe.map((j) => j.id)).toEqual(['j-done']);
  });
});

describe('Engagement: Byahe Bingo & 20-Ride Route Regulars', () => {
  it('generates a 9-cell weekly Byahe Bingo board and unlocks Route Regular at 20 rides', () => {
    const state = createInitialState();
    const bingo = evaluateByaheBingo(state);
    expect(bingo.cells.length).toBe(9);

    const repeated: Journey[] = Array.from({ length: 20 }, (_, i) => ({
      ...state.journeys[0],
      id: `rep-${i}`,
      originId: 'davao-city',
      originName: 'Davao City',
      destinationId: 'tagum-city',
      destinationName: 'Tagum City',
    }));
    const regulars = computeRouteRegulars(repeated);
    expect(regulars[0].unlocked).toBe(true);
    expect(regulars[0].ridesCount).toBe(20);
  });
});

describe('Barcode Scanner: IATA BCBP & Operator-Signed Larga QR', () => {
  it('decodes an IATA boarding pass and an operator-signed Larga QR pass with 100% accuracy', () => {
    const dests = [
      { id: 'davao-city', name: 'Davao City' },
      { id: 'manila', name: 'Manila' },
    ];

    // Standard IATA Resolution 792 BCBP string (DVO -> MNL, 5J 0962, Seat 14A)
    const bcbpRaw = 'M1MENDOZA/PAULO       EABC123 DVOMNL5J 0962 341Y014A0025 100';
    const flightDraft = tryDecodeStructuredBarcode(
      { text: bcbpRaw, format: 'PDF417' },
      dests,
      'test-boarding-pass.png'
    );
    expect(flightDraft).not.toBeNull();
    expect(flightDraft?.mode).toBe('airplane');
    expect(flightDraft?.originId).toBe('davao-city');
    expect(flightDraft?.destinationId).toBe('manila');
    expect(flightDraft?.seatNumber).toBe('14A');
    expect(flightDraft?.confidencePct).toBe(100);

    // Operator-Signed Larga QR JSON
    const opQr = JSON.stringify({
      platform: 'LARGA-POLYGON',
      ticketCode: 'OP-551029',
      route: 'Davao City -> Manila',
      operator: 'Partner Bus Co.',
      mode: 'bus',
      farePhp: 360,
      operatorAddress: '0x1234567890abcdef1234567890abcdef12345678',
      operatorSignature: '0x' + 'b'.repeat(130),
    });
    const opDraft = tryDecodeStructuredBarcode(
      { text: opQr, format: 'QRCode' },
      dests,
      'operator-qr.png'
    );
    expect(opDraft).not.toBeNull();
    expect(opDraft?.engineLabel).toContain('Operator-Signed Pass');
    expect(opDraft?.ticketCode).toBe('OP-551029');
  });
});
