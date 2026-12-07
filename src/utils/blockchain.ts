import type { SimulatedBlockchainProof } from '../types/larga';

/**
 * Simulated Blockchain Integration Layer for Larga Prototype.
 * Structured so real EVM / smart contract providers (e.g. ethers.js / viem)
 * can replace these deterministic mock functions without refactoring UI modules.
 */
export const LARGA_TICKET_CONTRACT = '0x71C9...4F2A (LargaTicketRegistry v0.1-sim)';
export const LARGA_SIM_NETWORK = 'Larga Testnet (Simulated)';

function pseudoHash(seed: string): string {
  let h1 = 0xdeadbeef ^ seed.length;
  let h2 = 0x41c6ce57 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  const part3 = ((h1 ^ h2) >>> 0).toString(16).padStart(8, '0');
  const part4 = (Math.imul(h1, 31) >>> 0).toString(16).padStart(8, '0');
  return `0x${part1}${part2}${part3}${part4}`;
}

export function mintSimulatedTicketProof(
  ticketCode: string,
  ownerAddress: string,
  timestampIso: string
): SimulatedBlockchainProof {
  const hash = pseudoHash(`${ticketCode}:${ownerAddress}:${timestampIso}`);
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
  const isHex = /^0x[0-9a-f]{32}$/i.test(proof.txHash);
  return {
    valid: proof.simulated && isHex && proof.blockNumber > 0,
    checkedAt: new Date().toISOString(),
    message: isHex
      ? `Simulated ledger match confirmed at block #${proof.blockNumber.toLocaleString()} (prototype mode — no real on-chain gas spent).`
      : 'Simulated proof signature mismatch.',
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
    platform: 'LARGA-SIM',
    code: params.ticketCode,
    route: `${params.origin}->${params.destination}`,
    depart: `${params.date} ${params.time}`,
    tx: params.txHash.slice(0, 18),
  });
}
