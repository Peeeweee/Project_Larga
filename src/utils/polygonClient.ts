import { createWalletClient, custom, type Address } from 'viem';
import { polygonAmoy } from 'viem/chains';

/**
 * Viem ABI matching contracts/LargaRegistry.sol for Polygon Amoy / Polygon PoS.
 */
export const LARGA_REGISTRY_ABI = [
  {
    type: 'function',
    name: 'issueTicketStamp',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'ticketHash', type: 'bytes32' },
      { name: 'farePhpCentavos', type: 'uint32' },
    ],
    outputs: [],
  },
  {
    type: 'function',
    name: 'markTicketBoarded',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'ticketHash', type: 'bytes32' }],
    outputs: [],
  },
  {
    type: 'function',
    name: 'confirmVisitStamp',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'destinationHash', type: 'bytes32' }],
    outputs: [],
  },
  {
    type: 'function',
    name: 'mintSoulboundBadge',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'badgeHash', type: 'bytes32' }],
    outputs: [],
  },
  {
    type: 'function',
    name: 'verifyTicket',
    stateMutability: 'view',
    inputs: [{ name: 'ticketHash', type: 'bytes32' }],
    outputs: [
      { name: 'exists', type: 'bool' },
      { name: 'owner', type: 'address' },
      { name: 'state', type: 'uint8' },
      { name: 'issuedAt', type: 'uint64' },
      { name: 'boardedAt', type: 'uint64' },
    ],
  },
] as const;

export interface EthereumProvider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  isMetaMask?: boolean;
  isCoinbaseWallet?: boolean;
  isRabby?: boolean;
  isPhantom?: boolean;
  isBraveWallet?: boolean;
  isTrust?: boolean;
  isOkxWallet?: boolean;
}

export interface DiscoveredWallet {
  uuid: string;
  name: string;
  icon?: string;
  rdns: string;
  provider: EthereumProvider;
}

export interface RecommendedWallet {
  id: string;
  name: string;
  rdnsHints: string[];
  tagline: string;
  installUrl: string;
}

export const RECOMMENDED_EVM_WALLETS: RecommendedWallet[] = [
  {
    id: 'metamask',
    name: 'MetaMask',
    rdnsHints: ['io.metamask', 'io.metamask.flask'],
    tagline: 'Most popular EVM & Polygon browser wallet',
    installUrl: 'https://metamask.io/download/',
  },
  {
    id: 'coinbase',
    name: 'Coinbase Wallet',
    rdnsHints: ['com.coinbase.wallet'],
    tagline: 'Self-custody wallet with Polygon support',
    installUrl: 'https://www.coinbase.com/wallet/downloads',
  },
  {
    id: 'rabby',
    name: 'Rabby Wallet',
    rdnsHints: ['io.rabby'],
    tagline: 'Multi-chain EVM wallet with tx previews',
    installUrl: 'https://rabby.io/',
  },
  {
    id: 'phantom',
    name: 'Phantom',
    rdnsHints: ['app.phantom'],
    tagline: 'Multi-chain wallet (Polygon, Ethereum & Solana)',
    installUrl: 'https://phantom.app/download',
  },
  {
    id: 'okx',
    name: 'OKX Wallet',
    rdnsHints: ['com.okex.wallet'],
    tagline: 'Web3 wallet popular across Southeast Asia',
    installUrl: 'https://www.okx.com/web3',
  },
  {
    id: 'trust',
    name: 'Trust Wallet',
    rdnsHints: ['com.trustwallet.app'],
    tagline: 'Multi-chain browser & mobile wallet',
    installUrl: 'https://trustwallet.com/browser-extension',
  },
];

let activeSelectedProvider: EthereumProvider | null = null;

export function setActiveEthereumProvider(provider: EthereumProvider | null): void {
  activeSelectedProvider = provider;
}

function getFallbackWindowProvider(): EthereumProvider | null {
  const w = window as unknown as { ethereum?: EthereumProvider };
  return w.ethereum ?? null;
}

function inferLegacyWalletName(p: EthereumProvider): string {
  if (p.isRabby) return 'Rabby Wallet';
  if (p.isCoinbaseWallet) return 'Coinbase Wallet';
  if (p.isPhantom) return 'Phantom';
  if (p.isOkxWallet) return 'OKX Wallet';
  if (p.isTrust) return 'Trust Wallet';
  if (p.isBraveWallet) return 'Brave Wallet';
  if (p.isMetaMask) return 'MetaMask';
  return 'Browser Web3 Wallet';
}

/**
 * Discovers all installed EIP-6963 browser wallets (MetaMask, Coinbase, Rabby, Phantom, OKX,
 * Trust, Brave, Rainbow, etc.) and falls back to legacy window.ethereum if none announce.
 */
export function subscribeToEip6963Wallets(
  onUpdate: (wallets: DiscoveredWallet[]) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const map = new Map<string, DiscoveredWallet>();

  const emit = () => {
    onUpdate(Array.from(map.values()));
  };

  const handleAnnounce = (event: Event) => {
    const customEvent = event as CustomEvent<{
      info?: { uuid?: string; name?: string; icon?: string; rdns?: string };
      provider?: EthereumProvider;
    }>;
    const detail = customEvent.detail;
    if (!detail?.provider || !detail?.info?.name) return;
    const key = detail.info.rdns || detail.info.uuid || detail.info.name;
    map.set(key, {
      uuid: detail.info.uuid || key,
      name: detail.info.name,
      icon: detail.info.icon,
      rdns: detail.info.rdns || key,
      provider: detail.provider,
    });
    emit();
  };

  window.addEventListener('eip6963:announceProvider', handleAnnounce);
  window.dispatchEvent(new Event('eip6963:requestProvider'));

  // Legacy fallback if browser has window.ethereum but extension didn't fire EIP-6963
  const fallbackTimer = window.setTimeout(() => {
    if (map.size === 0) {
      const legacy = getFallbackWindowProvider();
      if (legacy) {
        map.set('legacy-injected', {
          uuid: 'legacy-injected',
          name: inferLegacyWalletName(legacy),
          rdns: 'legacy.injected',
          provider: legacy,
        });
        emit();
      }
    }
  }, 150);

  return () => {
    window.clearTimeout(fallbackTimer);
    window.removeEventListener('eip6963:announceProvider', handleAnnounce);
  };
}

function getInjectedProvider(): EthereumProvider | null {
  return activeSelectedProvider || getFallbackWindowProvider();
}

export function isWeb3WalletAvailable(): boolean {
  return Boolean(getInjectedProvider());
}

/**
 * Connects MetaMask or any selected EIP-6963 / EIP-1193 wallet via Viem
 * and switches to Polygon Amoy Testnet (80002).
 */
export async function connectPolygonWallet(
  selectedProvider?: EthereumProvider,
  walletLabel?: string
): Promise<{
  address: Address;
  networkName: string;
  chainId: number;
  walletName: string;
}> {
  const provider = selectedProvider || getInjectedProvider();
  if (!provider) {
    throw new Error(
      'No browser Web3 wallet detected. Install MetaMask, Coinbase Wallet, Rabby, Phantom, or OKX Wallet — or sign in with Google.'
    );
  }
  activeSelectedProvider = provider;

  const client = createWalletClient({
    chain: polygonAmoy,
    transport: custom(provider),
  });

  const [address] = await client.requestAddresses();
  if (!address) {
    throw new Error('Wallet connection was cancelled.');
  }

  // Attempt to switch to Polygon Amoy Testnet (chainId 80002 = 0x13882)
  try {
    await client.switchChain({ id: polygonAmoy.id });
  } catch {
    try {
      await client.addChain({ chain: polygonAmoy });
    } catch {
      // User declined network switch; still keep connected address
    }
  }

  const chainId = await client.getChainId().catch(() => polygonAmoy.id);
  const networkName =
    chainId === polygonAmoy.id
      ? 'Polygon Amoy Testnet'
      : chainId === 137
      ? 'Polygon PoS Mainnet'
      : `EVM Chain #${chainId}`;

  return {
    address,
    networkName,
    chainId,
    walletName: walletLabel || inferLegacyWalletName(provider),
  };
}

/**
 * Signs a real EIP-191 personal message with the user's connected Polygon wallet via Viem.
 */
export async function signWithPolygonWallet(
  address: Address,
  message: string
): Promise<`0x${string}`> {
  const provider = getInjectedProvider();
  if (!provider) {
    throw new Error('Connect a Web3 wallet first to sign with Polygon.');
  }

  const client = createWalletClient({
    account: address,
    chain: polygonAmoy,
    transport: custom(provider),
  });

  return client.signMessage({ account: address, message });
}
