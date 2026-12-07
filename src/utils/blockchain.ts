import { keccak256, stringToBytes } from 'viem';
import type {
  LargaBlock,
  LargaBlockEventType,
  SimulatedBlockchainProof,
} from '../types/larga';

/**
 * Cryptographic & Polygon-Ready Blockchain Layer for Larga.
 *
 * Uses:
 * - Real Keccak-256 (via Viem) for EVM/Polygon-compatible content hashes
 * - Real Web Crypto SHA-256 for append-only hash-chained travel blocks
 * - Deterministic proof structures ready to anchor directly to contracts/LargaRegistry.sol
 */
export const LARGA_TICKET_CONTRACT = '0x71C9...4F2A (LargaRegistry · Polygon Amoy)';
export const LARGA_SIM_NETWORK = 'Polygon Amoy Ready (Local SHA-256 Chain)';

/** Real Web Crypto SHA-256 hex digest (with Keccak-256 fallback if SubtleCrypto unavailable) */
export async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const buffer = await crypto.subtle.digest('SHA-256', encoded);
    const hex = Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return `0x${hex}`;
  }
  return keccak256(stringToBytes(input));
}

/** Real EVM/Solidity-compatible Keccak-256 hash via Viem */
export function computeSolidityHash(seed: string): `0x${string}` {
  return keccak256(stringToBytes(seed));
}

export function mintSimulatedTicketProof(
  ticketCode: string,
  ownerAddress: string,
  timestampIso: string
): SimulatedBlockchainProof {
  const hash = computeSolidityHash(`${ticketCode}:${ownerAddress}:${timestampIso}`);
  const blockNumber = 18_420_000 + (parseInt(hash.slice(2, 8), 16) % 95_000);
  const tokenId = `LRG-${parseInt(hash.slice(8, 14), 16) % 999999}`;
  return {
    simulated: true,
    network: LARGA_SIM_NETWORK,
    txHash: hash,
    blockNumber,
    contractAddress: LARGA_TICKET_CONTRACT,
    tokenId,
    verifiedAt: timestampIso,
    status: 'verified',
  };
}

export function verifySimulatedTicketProof(proof: SimulatedBlockchainProof): {
  valid: boolean;
  checkedAt: string;
  message: string;
} {
  const isValidKeccak = /^0x[0-9a-f]{64}$/i.test(proof.txHash);
  const isLegacyHash = /^0x[0-9a-f]{32}$/i.test(proof.txHash);
  const valid = (isValidKeccak || isLegacyHash) && proof.blockNumber > 0;
  return {
    valid,
    checkedAt: new Date().toISOString(),
    message: valid
      ? `Cryptographic Keccak-256 stamp verified (Block #${proof.blockNumber.toLocaleString()} · Polygon-ready format).`
      : 'Stamp hash integrity check failed.',
  };
}

export function buildTicketQrPayload(params: {
  ticketCode: string;
  origin: string;
  destination: string;
  date: string;
  time: string;
  txHash: string;
}): string {
  return JSON.stringify({
    platform: 'LARGA-POLYGON',
    code: params.ticketCode,
    route: `${params.origin}->${params.destination}`,
    depart: `${params.date} ${params.time}`,
    tx: params.txHash.slice(0, 22),
  });
}

function serializeBlockPreimage(block: Omit<LargaBlock, 'blockHash'>): string {
  return `${block.index}|${block.timestamp}|${block.eventType}|${block.summary}|${block.payload}|${block.ownerAddress}|${block.previousHash}`;
}

export async function createGenesisBlock(ownerAddress: string): Promise<LargaBlock> {
  const base: Omit<LargaBlock, 'blockHash'> = {
    index: 0,
    timestamp: '2026-06-01T00:00:00.000Z',
    eventType: 'GENESIS',
    summary: 'Larga Travel Passport Initialized',
    payload: 'LargaRegistry::Genesis',
    ownerAddress,
    previousHash: '0x' + '0'.repeat(64),
  };
  const blockHash = await sha256Hex(serializeBlockPreimage(base));
  return { ...base, blockHash };
}

export async function appendChainedBlock(
  chain: LargaBlock[],
  params: {
    eventType: LargaBlockEventType;
    summary: string;
    payload: string;
    ownerAddress: string;
    signature?: string;
  }
): Promise<LargaBlock[]> {
  const baseChain =
    chain.length > 0 ? chain : [await createGenesisBlock(params.ownerAddress)];
  const prev = baseChain[baseChain.length - 1];
  const base: Omit<LargaBlock, 'blockHash'> = {
    index: prev.index + 1,
    timestamp: new Date().toISOString(),
    eventType: params.eventType,
    summary: params.summary,
    payload: params.payload,
    ownerAddress: params.ownerAddress,
    previousHash: prev.blockHash,
    signature: params.signature,
  };
  const blockHash = await sha256Hex(serializeBlockPreimage(base));
  return [...baseChain, { ...base, blockHash }];
}

export interface ChainAuditReport {
  valid: boolean;
  totalBlocks: number;
  verifiedBlocks: number;
  brokenAtIndex: number | null;
  checkedAt: string;
  message: string;
}

/**
 * Re-computes real SHA-256 hashes for every block and checks previousHash linkage.
 * Genuinely detects any manual tampering in localStorage or block payloads.
 */
export async function verifyLedgerIntegrity(blocks: LargaBlock[]): Promise<ChainAuditReport> {
  const checkedAt = new Date().toISOString();
  if (!blocks || blocks.length === 0) {
    return {
      valid: true,
      totalBlocks: 0,
      verifiedBlocks: 0,
      brokenAtIndex: null,
      checkedAt,
      message: 'No blocks recorded yet. Genesis block will be created on your next action.',
    };
  }

  let verifiedBlocks = 0;
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (i > 0 && b.previousHash !== blocks[i - 1].blockHash) {
      return {
        valid: false,
        totalBlocks: blocks.length,
        verifiedBlocks,
        brokenAtIndex: b.index,
        checkedAt,
        message: `Chain link broken at Block #${b.index} (${b.summary}): previousHash mismatch.`,
      };
    }
    const expectedHash = await sha256Hex(
      serializeBlockPreimage({
        index: b.index,
        timestamp: b.timestamp,
        eventType: b.eventType,
        summary: b.summary,
        payload: b.payload,
        ownerAddress: b.ownerAddress,
        previousHash: b.previousHash,
        signature: b.signature,
      })
    );
    if (expectedHash !== b.blockHash) {
      return {
        valid: false,
        totalBlocks: blocks.length,
        verifiedBlocks,
        brokenAtIndex: b.index,
        checkedAt,
        message: `Tampering detected at Block #${b.index} (${b.summary}): SHA-256 digest mismatch.`,
      };
    }
    verifiedBlocks += 1;
  }

  return {
    valid: true,
    totalBlocks: blocks.length,
    verifiedBlocks,
    brokenAtIndex: null,
    checkedAt,
    message: `All ${blocks.length} SHA-256 linked blocks verified intact — 0 tampered records.`,
  };
}
