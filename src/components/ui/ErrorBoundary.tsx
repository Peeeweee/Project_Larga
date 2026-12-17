import React from 'react';
import { AlertTriangle, Download, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

/**
 * Global React Error Boundary:
 * Catches unexpected runtime errors so Larga never shows a blank white screen,
 * and lets the user reload or rescue their localStorage Travel Chain backup.
 */
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('[Larga ErrorBoundary]', error);
  }

  private handleRescueBackup = () => {
    try {
      const dump: Record<string, string | null> = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('larga')) {
          dump[k] = localStorage.getItem(k);
        }
      }
      const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `larga-emergency-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // ignore storage errors
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center p-6">
        <div className="larga-surface rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-5 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[var(--bg-elevated)] border-2 border-[var(--border-strong)] flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-sketch text-3xl font-bold">Something bumped the route</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Your saved trips, tickets, and SHA-256 Travel Chain are still safe on your device.
            </p>
          </div>
          <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] p-3 font-mono-code text-[11px] text-[var(--text-secondary)] break-words">
            {this.state.message}
          </div>
          <div className="flex items-center justify-center gap-2.5 flex-wrap pt-1">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="larga-btn-primary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reload Larga
            </button>
            <button
              type="button"
              onClick={this.handleRescueBackup}
              className="larga-btn-secondary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Rescue Backup (.json)
            </button>
          </div>
        </div>
      </div>
    );
  }
}
