import React, { useEffect, useState } from 'react';
import {
  Wallet,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { Modal } from './Primitives';
import {
  RECOMMENDED_EVM_WALLETS,
  subscribeToEip6963Wallets,
  type DiscoveredWallet,
  type EthereumProvider,
} from '../../utils/polygonClient';

interface WalletPickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelectWallet: (provider: EthereumProvider, walletName: string) => Promise<{ ok: boolean; error?: string }>;
}

/**
 * Pure B&W Ink-Sketch EIP-6963 Multi-Wallet Picker.
 * Auto-detects MetaMask, Coinbase Wallet, Rabby, Phantom (EVM), OKX, Trust, Brave, Rainbow,
 * and shows install links for popular Polygon-compatible wallets if none are installed.
 */
export const WalletPickerModal: React.FC<WalletPickerModalProps> = ({
  open,
  onClose,
  onSelectWallet,
}) => {
  const [wallets, setWallets] = useState<DiscoveredWallet[]>([]);
  const [connectingUuid, setConnectingUuid] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setConnectingUuid(null);
    return subscribeToEip6963Wallets(setWallets);
  }, [open]);

  const handleConnect = async (wallet: DiscoveredWallet) => {
    setError(null);
    setConnectingUuid(wallet.uuid);
    const res = await onSelectWallet(wallet.provider, wallet.name);
    setConnectingUuid(null);
    if (!res.ok) {
      setError(res.error || `Could not connect to ${wallet.name}.`);
    } else {
      onClose();
    }
  };

  const detectedRdnsSet = new Set(wallets.map((w) => w.rdns.toLowerCase()));
  const detectedNameSet = new Set(wallets.map((w) => w.name.toLowerCase()));
  const notInstalledRecommended = RECOMMENDED_EVM_WALLETS.filter(
    (rec) =>
      !rec.rdnsHints.some((hint) => detectedRdnsSet.has(hint)) &&
      !detectedNameSet.has(rec.name.toLowerCase())
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Connect a Web3 Wallet"
      subtitle="Auto-detects any Polygon / EVM browser wallet via EIP-6963."
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4 text-xs">
        {error && (
          <div className="rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2.5 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[var(--text-primary)]" />
            <span className="text-[var(--text-primary)] font-medium">{error}</span>
          </div>
        )}

        {/* Detected Installed Wallets */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Detected in Your Browser
            </span>
            <span className="font-mono-code text-[10px] text-[var(--text-muted)]">
              {wallets.length} found
            </span>
          </div>

          {wallets.length > 0 ? (
            <div className="space-y-2">
              {wallets.map((wallet) => {
                const isConnecting = connectingUuid === wallet.uuid;
                return (
                  <button
                    key={wallet.uuid}
                    type="button"
                    disabled={Boolean(connectingUuid)}
                    onClick={() => void handleConnect(wallet)}
                    className="w-full p-3 rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] flex items-center justify-center shrink-0 overflow-hidden p-1">
                        {wallet.icon ? (
                          <img
                            src={wallet.icon}
                            alt={wallet.name}
                            className="w-full h-full object-contain grayscale contrast-125"
                          />
                        ) : (
                          <Wallet className="w-4 h-4 text-[var(--text-primary)]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                          <span className="truncate">{wallet.name}</span>
                          <span className="px-1.5 py-0.5 rounded-full text-[8px] font-mono-code uppercase bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] shrink-0">
                            READY
                          </span>
                        </div>
                        <div className="text-[10px] font-mono-code text-[var(--text-muted)] truncate">
                          {wallet.rdns} · Polygon Amoy / EVM
                        </div>
                      </div>
                    </div>

                    {isConnecting ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[var(--text-primary)] shrink-0" />
                    ) : (
                      <ArrowRight className="w-4 h-4 text-[var(--text-primary)] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/65 p-4 text-center space-y-1.5">
              <Wallet className="w-5 h-5 mx-auto text-[var(--text-secondary)]" />
              <div className="font-bold text-[var(--text-primary)]">
                No Web3 wallet extension detected
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                Install any Polygon-compatible wallet below and refresh, or close this dialog and use{' '}
                <strong>Continue with Google</strong> — Larga still gives you a free SHA-256 Travel Chain.
              </p>
            </div>
          )}
        </div>

        {/* Supported / Installable Wallets */}
        {notInstalledRecommended.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Supported Polygon / EVM Wallets
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {notInstalledRecommended.map((rec) => (
                <a
                  key={rec.id}
                  href={rec.installUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 rounded-xl border border-[var(--border-hairline)] hover:border-[var(--border-strong)] bg-[var(--bg-surface)] flex items-center justify-between gap-2 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-[var(--text-primary)] truncate">
                      {rec.name}
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)] truncate">
                      {rec.tagline}
                    </div>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Gasless Guarantee Footer */}
        <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3.5 py-2.5 flex items-start gap-2 text-[11px] text-[var(--text-secondary)]">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[var(--text-primary)]" />
          <span>
            <strong className="text-[var(--text-primary)]">100% Gasless Sign-In:</strong> Larga only reads your public{' '}
            <span className="font-mono-code">0x</span> address and switches to Polygon Amoy. No tokens or gas fees required.
          </span>
        </div>

        {wallets.length > 0 && (
          <div className="flex items-center justify-center gap-1.5 text-[10px] font-mono-code text-[var(--text-muted)]">
            <CheckCircle2 className="w-3 h-3" />
            EIP-6963 Multi-Wallet Standard · Powered by Viem
          </div>
        )}
      </div>
    </Modal>
  );
};
