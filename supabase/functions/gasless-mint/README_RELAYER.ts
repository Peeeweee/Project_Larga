/**
 * Supabase Edge Function Template — Sponsored (Gasless) Polygon Minting & Auto-Anchor Relayer (#11 & #14)
 *
 * Deploy with:
 *   supabase functions deploy gasless-mint
 * Set secrets:
 *   supabase secrets set RELAYER_PRIVATE_KEY=0x... LARGA_REGISTRY_ADDRESS=0x... POLYGON_AMOY_RPC=https://rpc-amoy.polygon.technology
 *
 * Strictly enforces hashes-only privacy (#26): only 32-byte keccak256 hashes are relayed on-chain.
 */
export const GASLESS_RELAYER_SPEC = {
  endpoint: '/functions/v1/gasless-mint',
  methods: ['POST'],
  payloadSchema: {
    action: "'mint_badge' | 'anchor_chain'",
    travelerAddress: '0x... (40 hex chars)',
    hashBytes32: '0x... (64 hex chars)',
    blockCount: 'number (for anchor_chain)',
  },
  contractFunctions: ['mintSoulboundBadgeFor(address,bytes32)', 'anchorChainHead(bytes32,uint32)'],
} as const;
