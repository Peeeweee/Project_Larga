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

interface EthereumProvider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
}

function getInjectedProvider(): EthereumProvider | null {
  const w = window as unknown as { ethereum?: EthereumProvider };
  return w.ethereum ?? null;
}

export function isWeb3WalletAvailable(): boolean {
  return Boolean(getInjectedProvider());
}

/**
 * Connects MetaMask or any EIP-1193 wallet via Viem and switches to Polygon Amoy Testnet (80002).
 */
export async function connectPolygonWallet(): Promise<{
  address: Address;
  networkName: string;
  chainId: number;
}> {
  const provider = getInjectedProvider();
  if (!provider) {
    throw new Error(
      'No browser wallet (MetaMask) detected. You can keep using your built-in gasless Travel Pass ID.'
    );
  }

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

  return { address, networkName, chainId };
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
    throw new Error('Connect MetaMask first to sign with a Polygon wallet.');
  }

  const client = createWalletClient({
    account: address,
    chain: polygonAmoy,
    transport: custom(provider),
  });

  return client.signMessage({ account: address, message });
}
