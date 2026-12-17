import React, { useEffect, useRef, useState } from 'react';
import {
  Upload,
  Camera,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  X,
  Check,
  Clock,
  ChevronRight,
  Plus,
  QrCode,
  VideoOff,
} from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import type { TransportMode } from '../types/larga';
import {
  decodeBarcodeHitToOutcome,
  SAMPLE_OFFICIAL_TICKETS,
  scanTicketImageLocally,
  type ScannedTicketDraft,
} from '../utils/ocrScanner';
import { scanBarcodeLocally } from '../utils/barcodeScanner';
import { verifyTicketOnPolygon } from '../utils/polygonClient';
import { FREE_MONTHLY_SCAN_LIMIT } from '../data/ecosystemData';
import {
  ALL_TRANSPORT_MODES,
  formatMoney,
  formatShortDate,
  TRANSPORT_MODE_META,
} from '../utils/format';
import { ConfirmDialog, ModeIcon } from '../components/ui/Primitives';
import { getTranslations } from '../i18n/translations';

interface RejectedScanState {
  reason: string;
  rawTextPreview: string;
  ocrConfidencePct: number;
}

export const ScanTicketPage: React.FC = () => {
  const { state, metrics, saveScannedTicketAndTrip, setActivePage, openLogTripModal } = useLarga();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanStatus, setScanStatus] = useState('Reading ticket...');
  const [scanProgress, setScanProgress] = useState(0);
  const [rejected, setRejected] = useState<RejectedScanState | null>(null);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [draft, setDraft] = useState<ScannedTicketDraft | null>(null);
  const [confirmVisited, setConfirmVisited] = useState(true);
  const [dragOver, setDragOver] = useState(false);
  const [liveCameraOpen, setLiveCameraOpen] = useState(false);
  const [liveCameraError, setLiveCameraError] = useState<string | null>(null);

  const stopLiveCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setLiveCameraOpen(false);
  };

  useEffect(() => {
    if (!liveCameraOpen) return;
    let cancelled = false;
    let timerId: number | null = null;
    let busy = false;

    const startCamera = async () => {
      setLiveCameraError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setLiveCameraError('Live camera access is not supported in this browser.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        const offscreen = document.createElement('canvas');
        const ctx = offscreen.getContext('2d', { willReadFrequently: true });
        const dests = state.destinations.map((d) => ({ id: d.id, name: d.name }));

        const tick = async () => {
          if (cancelled || !videoRef.current || !ctx) return;
          const v = videoRef.current;
          if (!busy && v.readyState >= 2 && v.videoWidth > 0 && v.videoHeight > 0) {
            busy = true;
            try {
              offscreen.width = v.videoWidth;
              offscreen.height = v.videoHeight;
              ctx.drawImage(v, 0, 0, offscreen.width, offscreen.height);
              const imgData = ctx.getImageData(0, 0, offscreen.width, offscreen.height);
              const hit = await scanBarcodeLocally(imgData);
              if (hit && !cancelled) {
                const outcome = decodeBarcodeHitToOutcome(hit, dests, 'Live Camera');
                stopLiveCamera();
                if (outcome.isTicket) {
                  setDraft(outcome.draft);
                } else {
                  setRejected({
                    reason: outcome.reason,
                    rawTextPreview: outcome.rawTextPreview,
                    ocrConfidencePct: Math.round(outcome.ocrConfidencePct),
                  });
                }
                return;
              }
            } finally {
              busy = false;
            }
          }
          if (!cancelled) {
            timerId = window.setTimeout(() => void tick(), 280);
          }
        };

        timerId = window.setTimeout(() => void tick(), 350);
      } catch (err) {
        if (!cancelled) {
          setLiveCameraError(
            err instanceof Error
              ? err.message
              : 'Camera permission denied. You can still upload a ticket photo below.'
          );
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [liveCameraOpen, state.destinations]);

  const currency = state.settings.currency;
  const t = getTranslations(state.settings.language);
  const planTier = state.settings.planTier || 'free';
  const scansThisMonth = state.tickets.filter((tk) =>
    tk.purchasedAt.startsWith(new Date().toISOString().slice(0, 7))
  ).length;
  const recentTickets = state.tickets.slice(0, 4);
  const budgetPct = Math.min(
    100,
    Math.round((metrics.thisMonthExpensesPhp / Math.max(1, state.settings.monthlyBudgetPhp)) * 100)
  );

  const handleFile = async (file: File) => {
    if (planTier === 'free' && scansThisMonth >= FREE_MONTHLY_SCAN_LIMIT) {
      setRejected({
        reason: `Free plan limit reached (${FREE_MONTHLY_SCAN_LIMIT}/${FREE_MONTHLY_SCAN_LIMIT} scans this month). Switch to Larga Premium in Plans & Partners for unlimited scans, or log this ride manually for free.`,
        rawTextPreview: '',
        ocrConfidencePct: 0,
      });
      return;
    }
    setRejected(null);
    setDraft(null);
    setFileName(file.name);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
    setScanning(true);
    setScanProgress(10);
    setScanStatus('Preparing image...');

    try {
      const outcome = await scanTicketImageLocally(
        file,
        state.destinations.map((d) => ({ id: d.id, name: d.name })),
        (status, pct) => {
          setScanStatus(status);
          setScanProgress(pct);
        }
      );

      if (outcome.isTicket) {
        // #12 First-Use Ticket Check: reject already-used / already-boarded tickets locally & on Polygon
        const code = outcome.draft.ticketCode.trim().toUpperCase();
        const alreadyUsedLocal = state.tickets.find(
          (t) => t.ticketCode.toUpperCase() === code && t.status === 'used'
        );
        const onChain = await verifyTicketOnPolygon(code).catch(() => null);
        const alreadyBoardedOnChain = Boolean(onChain?.exists && onChain.state === 2);

        if (alreadyUsedLocal || alreadyBoardedOnChain) {
          setRejected({
            reason: `Reused Ticket Rejected (${code}): This pass was already boarded/used${
              alreadyBoardedOnChain ? ' on Polygon LargaRegistry' : ' in your travel record'
            }. Larga blocks second scans to prevent ticket reuse.`,
            rawTextPreview: outcome.draft.rawTextPreview,
            ocrConfidencePct: outcome.draft.confidencePct,
          });
        } else {
          setDraft(outcome.draft);
        }
      } else {
        setRejected({
          reason: outcome.reason,
          rawTextPreview: outcome.rawTextPreview,
          ocrConfidencePct: Math.round(outcome.ocrConfidencePct),
        });
      }
    } catch (err) {
      setRejected({
        reason: err instanceof Error ? err.message : 'Could not process this image.',
        rawTextPreview: '',
        ocrConfidencePct: 0,
      });
    } finally {
      setScanning(false);
    }
  };

  const handlePickSample = (sample: (typeof SAMPLE_OFFICIAL_TICKETS)[number]) => {
    setRejected(null);
    setPreviewUrl(null);
    setFileName(sample.title);
    setScanning(true);
    setScanStatus('Loading sample ticket...');
    setScanProgress(65);
    window.setTimeout(() => {
      setDraft({ ...sample.draft });
      setScanning(false);
    }, 240);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setConfirmSaveOpen(true);
  };

  const executeSaveScannedTicket = () => {
    if (!draft) return;
    const origin = state.destinations.find((d) => d.id === draft.originId);
    const dest = state.destinations.find((d) => d.id === draft.destinationId);
    saveScannedTicketAndTrip({
      originId: origin?.id || draft.originId,
      originName: origin?.name || draft.originName,
      destinationId: dest?.id || draft.destinationId,
      destinationName: dest?.name || draft.destinationName,
      mode: draft.mode,
      operator: draft.operator,
      farePhp: Number(draft.farePhp) || 0,
      distanceKm: Number(draft.distanceKm) || 0,
      date: draft.date,
      time: draft.time,
      ticketCode: draft.ticketCode,
      seatNumber: draft.seatNumber,
      notes: draft.notes,
      visitConfirmed: confirmVisited,
    });
    resetScanner();
  };

  const resetScanner = () => {
    setDraft(null);
    setRejected(null);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setFileName(null);
    setScanProgress(0);
  };

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  return (
    <div className="space-y-6">
      {/* Hidden file & camera inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = '';
        }}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = '';
        }}
      />

      {/* Full-Width Header in B&W Ink-Sketch Style */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-sketch text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-tight">
            <span className="ink-highlight">
              {draft ? 'Confirm scanned ticket' : t.pages.scanTitle}
            </span>
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1.5">
            {draft
              ? `${draft.confidencePct}% match · ${draft.engineLabel} · Review details and save.`
              : t.pages.scanSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setActivePage('ecosystem')}
            className="px-3 py-1.5 rounded-full text-[11px] font-mono-code font-bold border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {planTier === 'free'
              ? `Free: ${scansThisMonth}/${FREE_MONTHLY_SCAN_LIMIT} scans/mo`
              : `${planTier.toUpperCase()} · Unlimited scans`}
          </button>
          {draft || rejected ? (
            <button
              type="button"
              onClick={resetScanner}
              className="larga-btn-secondary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Scan another
            </button>
          ) : (
            <button
              type="button"
              onClick={openLogTripModal}
              className="larga-btn-secondary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add manually
            </button>
          )}
        </div>
      </div>

      {/* 12-Column Balanced Bento Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {rejected ? (
            /* Honest Rejection Card when uploaded image is NOT a transport ticket */
            <div className="larga-surface rounded-2xl p-6 space-y-5">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5 text-[var(--text-primary)]" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[var(--text-primary)]">
                    This doesn&apos;t look like a transport ticket
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                    {rejected.reason}
                  </p>
                </div>
              </div>

              {previewUrl && (
                <img
                  src={previewUrl}
                  alt="Uploaded non-ticket"
                  className="w-full max-h-60 object-contain rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)]"
                />
              )}

              {rejected.rawTextPreview && (
                <details className="rounded-xl bg-[var(--bg-elevated)] px-4 py-3 text-xs">
                  <summary className="cursor-pointer font-medium text-[var(--text-secondary)]">
                    See text read from this image ({rejected.ocrConfidencePct}% confidence)
                  </summary>
                  <pre className="mt-2 pt-2 border-t border-[var(--border-hairline)] font-mono-code text-[11px] text-[var(--text-muted)] whitespace-pre-wrap break-words">
                    {rejected.rawTextPreview}
                  </pre>
                </details>
              )}

              <div className="flex items-center gap-2.5 flex-wrap pt-1">
                <button
                  type="button"
                  onClick={() => {
                    resetScanner();
                    fileInputRef.current?.click();
                  }}
                  className="larga-btn-primary px-4 py-2.5 rounded-full text-xs font-medium cursor-pointer"
                >
                  Upload a ticket photo
                </button>
                <button
                  type="button"
                  onClick={openLogTripModal}
                  className="larga-btn-secondary px-4 py-2.5 rounded-full text-xs font-medium cursor-pointer"
                >
                  Enter trip manually instead
                </button>
              </div>
            </div>
          ) : !draft ? (
            <>
              {/* Live QR / PDF417 / Aztec Boarding Pass Camera Viewfinder */}
              {liveCameraOpen ? (
                <div className="larga-surface rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <QrCode className="w-4 h-4 text-[var(--text-primary)]" />
                      <span className="text-sm font-bold text-[var(--text-primary)]">
                        Live Barcode &amp; Boarding Pass Scanner
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={stopLiveCamera}
                      className="larga-btn-secondary px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <VideoOff className="w-3.5 h-3.5" />
                      Close camera
                    </button>
                  </div>

                  {liveCameraError ? (
                    <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] p-4 text-xs text-[var(--text-secondary)] space-y-2">
                      <div className="font-bold text-[var(--text-primary)]">Camera unavailable</div>
                      <p>{liveCameraError}</p>
                    </div>
                  ) : (
                    <div className="relative rounded-2xl overflow-hidden bg-black border-[1.5px] border-[var(--border-strong)] aspect-video">
                      <video
                        ref={videoRef}
                        playsInline
                        muted
                        className="w-full h-full object-cover"
                      />
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        <div className="w-56 h-36 sm:w-72 sm:h-40 rounded-2xl border-2 border-white/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
                      </div>
                      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/75 text-white text-[11px] font-mono-code whitespace-nowrap">
                        Align QR, PDF417, or Aztec barcode inside frame
                      </div>
                    </div>
                  )}
                </div>
              ) : (
              /* Scanner Dropzone */
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleFile(file);
                }}
                onClick={() => !scanning && fileInputRef.current?.click()}
                className={`larga-dropzone rounded-2xl px-6 py-12 text-center cursor-pointer flex flex-col items-center justify-center gap-4 ${
                  dragOver ? 'border-[var(--text-primary)] bg-[var(--bg-hover)]' : ''
                }`}
              >
                {scanning ? (
                  <div className="py-4 space-y-3 w-full max-w-xs">
                    <div className="w-9 h-9 rounded-full border-2 border-[var(--text-primary)] border-t-transparent animate-spin mx-auto" />
                    <div className="text-sm font-medium text-[var(--text-primary)]">
                      {scanStatus}
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--bg-surface)] overflow-hidden border border-[var(--border-hairline)]">
                      <div
                        className="h-full bg-[var(--text-primary)] transition-all duration-200"
                        style={{ width: `${scanProgress}%` }}
                      />
                    </div>
                    <div className="text-[11px] font-mono-code text-[var(--text-muted)]">
                      {scanProgress}% · {fileName}
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] flex items-center justify-center">
                      <Upload className="w-5 h-5 text-[var(--text-primary)]" />
                    </div>
                    <div className="space-y-1">
                      <div className="text-sm font-semibold text-[var(--text-primary)]">
                        Drop your official ticket photo here
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">
                        Auto-decodes QR / PDF417 boarding passes first, then local thermal OCR
                      </div>
                    </div>
                    <div
                      className="flex items-center justify-center flex-wrap gap-2.5 pt-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="larga-btn-primary px-5 py-2.5 rounded-full text-xs font-medium cursor-pointer"
                      >
                        Upload photo
                      </button>
                      <button
                        type="button"
                        onClick={() => cameraInputRef.current?.click()}
                        className="larga-btn-secondary px-4 py-2.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        Take photo
                      </button>
                      <button
                        type="button"
                        onClick={() => setLiveCameraOpen(true)}
                        className="larga-btn-secondary px-4 py-2.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        Live QR / Barcode
                      </button>
                    </div>
                  </>
                )}
              </div>
              )}

              {/* Sample Official Tickets */}
              <div className="space-y-2.5">
                <div className="text-xs font-medium text-[var(--text-secondary)]">
                  Or test with a sample official ticket
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {SAMPLE_OFFICIAL_TICKETS.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => handlePickSample(sample)}
                      className="larga-surface group flex items-center justify-between gap-3 p-3.5 rounded-2xl hover:bg-[var(--bg-elevated)] transition-colors text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--text-primary)] shrink-0">
                          <ModeIcon mode={sample.draft.mode} className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                            {sample.draft.originName} → {sample.draft.destinationName}
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">
                            {sample.draft.operator} ·{' '}
                            <span className="font-mono-code">
                              {formatMoney(sample.draft.farePhp, currency)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:translate-x-0.5 transition-all shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            /* Scanned Ticket Visual Stub / Photo Preview */
            <div className="larga-surface rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {draft.engineLabel}
                </span>
                <span className="text-xs font-mono-code px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] text-[var(--text-primary)]">
                  {draft.confidencePct}% match
                </span>
              </div>

              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Scanned ticket"
                  className="w-full max-h-80 object-contain rounded-xl bg-[var(--bg-elevated)]"
                />
              ) : (
                <div className="rounded-2xl bg-[var(--bg-elevated)] p-6 space-y-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] flex items-center justify-center">
                        <ModeIcon mode={draft.mode} className="w-4 h-4" />
                      </span>
                      <div>
                        <div className="text-xs font-semibold text-[var(--text-primary)]">
                          {draft.operator}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          Seat {draft.seatNumber}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono-code text-xs text-[var(--text-secondary)]">
                      {draft.ticketCode}
                    </span>
                  </div>

                  <div className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-[11px] text-[var(--text-muted)]">From</div>
                      <div className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                        {draft.originName}
                      </div>
                    </div>
                    <ArrowRight className="w-5 h-5 text-[var(--text-muted)] shrink-0" />
                    <div className="text-right">
                      <div className="text-[11px] text-[var(--text-muted)]">To</div>
                      <div className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                        {draft.destinationName}
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-dashed border-[var(--border-strong)] flex items-center justify-between text-xs">
                    <span className="text-[var(--text-secondary)]">
                      {formatShortDate(draft.date)} · {draft.time}
                    </span>
                    <span className="font-mono-code text-base font-semibold text-[var(--text-primary)]">
                      {formatMoney(draft.farePhp, currency)}
                    </span>
                  </div>
                </div>
              )}

              <details className="rounded-xl bg-[var(--bg-elevated)] px-4 py-3 text-xs">
                <summary className="cursor-pointer font-medium text-[var(--text-secondary)]">
                  View scanned text
                </summary>
                <pre className="mt-2 pt-2 border-t border-[var(--border-hairline)] font-mono-code text-[11px] text-[var(--text-secondary)] whitespace-pre-wrap break-words">
                  {draft.rawTextPreview}
                </pre>
              </details>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {!draft ? (
            <>
              {/* Monthly Snapshot */}
              <div className="larga-surface rounded-2xl p-5 space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    This month
                  </span>
                  <button
                    type="button"
                    onClick={() => setActivePage('analytics')}
                    className="text-xs font-medium text-[var(--text-primary)] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                  >
                    Spending <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-2xl font-semibold tracking-tight font-mono-code text-[var(--text-primary)]">
                      {formatMoney(metrics.thisMonthExpensesPhp, currency)}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                      of {formatMoney(state.settings.monthlyBudgetPhp, currency)} budget
                    </div>
                  </div>
                  <div>
                    <div className="text-2xl font-semibold tracking-tight font-mono-code text-[var(--text-primary)]">
                      {metrics.totalDestinationsVisited}
                      <span className="text-sm font-normal text-[var(--text-muted)]">
                        /{metrics.totalDestinationsCount}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                      places visited
                    </div>
                  </div>
                </div>

                <div className="h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--text-primary)] transition-all"
                    style={{ width: `${budgetPct}%` }}
                  />
                </div>
              </div>

              {/* Recent Tickets */}
              <div className="larga-surface rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    Recent tickets
                  </span>
                  <button
                    type="button"
                    onClick={() => setActivePage('tickets')}
                    className="text-xs font-medium text-[var(--text-primary)] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                  >
                    View all <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="divide-y divide-[var(--border-hairline)]">
                  {recentTickets.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActivePage('tickets')}
                      className="w-full py-3 first:pt-1 last:pb-0 flex items-center justify-between gap-3 text-left hover:opacity-75 transition-opacity cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-xl bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--text-primary)] shrink-0">
                          <ModeIcon mode={t.mode} className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                            {t.originName} → {t.destinationName}
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)] flex items-center gap-1.5 mt-0.5">
                            <Clock className="w-3 h-3 shrink-0" />
                            <span>{formatShortDate(t.departureDate)}</span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-0.5 text-[var(--text-secondary)]">
                              <ShieldCheck className="w-3 h-3" /> Verified
                            </span>
                          </div>
                        </div>
                      </div>
                      <span className="font-mono-code text-xs font-semibold text-[var(--text-primary)] shrink-0">
                        {formatMoney(t.totalFarePhp, currency)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            /* Confirm & Edit Form */
            <form
              onSubmit={handleSave}
              className="larga-surface rounded-2xl p-6 space-y-4 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1.5">
                    From
                  </label>
                  <select
                    value={draft.originId}
                    onChange={(e) => {
                      const found = state.destinations.find((d) => d.id === e.target.value);
                      setDraft({
                        ...draft,
                        originId: e.target.value,
                        originName: found?.name || draft.originName,
                      });
                    }}
                    className="larga-input w-full px-3 py-2 rounded-xl text-sm"
                  >
                    {state.destinations.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1.5">
                    To
                  </label>
                  <select
                    value={draft.destinationId}
                    onChange={(e) => {
                      const found = state.destinations.find((d) => d.id === e.target.value);
                      setDraft({
                        ...draft,
                        destinationId: e.target.value,
                        destinationName: found?.name || draft.destinationName,
                      });
                    }}
                    className="larga-input w-full px-3 py-2 rounded-xl text-sm"
                  >
                    {state.destinations.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1.5">
                    Transport
                  </label>
                  <select
                    value={draft.mode}
                    onChange={(e) =>
                      setDraft({ ...draft, mode: e.target.value as TransportMode })
                    }
                    className="larga-input w-full px-3 py-2 rounded-xl text-sm"
                  >
                    {ALL_TRANSPORT_MODES.map((m) => (
                      <option key={m} value={m}>
                        {TRANSPORT_MODE_META[m].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1.5">
                    Operator
                  </label>
                  <input
                    type="text"
                    value={draft.operator}
                    onChange={(e) => setDraft({ ...draft, operator: e.target.value })}
                    className="larga-input w-full px-3 py-2 rounded-xl text-sm"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1.5">
                    Fare (₱)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={draft.farePhp}
                    onChange={(e) =>
                      setDraft({ ...draft, farePhp: Number(e.target.value) || 0 })
                    }
                    className="larga-input w-full px-3 py-2 rounded-xl text-sm font-mono-code"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1.5">
                    Date
                  </label>
                  <input
                    type="date"
                    value={draft.date}
                    onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                    className="larga-input w-full px-2.5 py-2 rounded-xl text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1.5">
                    Ticket #
                  </label>
                  <input
                    type="text"
                    value={draft.ticketCode}
                    onChange={(e) => setDraft({ ...draft, ticketCode: e.target.value })}
                    className="larga-input w-full px-3 py-2 rounded-xl text-sm font-mono-code"
                  />
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl bg-[var(--bg-elevated)] cursor-pointer">
                <span className="text-xs font-medium text-[var(--text-primary)]">
                  Mark {draft.destinationName} as visited on my map
                </span>
                <input
                  type="checkbox"
                  checked={confirmVisited}
                  onChange={(e) => setConfirmVisited(e.target.checked)}
                  className="w-4 h-4 accent-black dark:accent-white"
                />
              </label>

              <button
                type="submit"
                className="larga-btn-primary w-full py-3 rounded-full text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Save ticket · {formatMoney(draft.farePhp, currency)}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Branded Confirmation Notifier for Saving Scanned Ticket to Chain */}
      <ConfirmDialog
        open={confirmSaveOpen && Boolean(draft)}
        onClose={() => setConfirmSaveOpen(false)}
        onConfirm={executeSaveScannedTicket}
        actionType="transaction"
        badge="SCAN · SHA-256 BLOCK"
        title="Save & stamp scanned ticket?"
        description="This will save your scanned ticket to My Trips & Tickets and seal a verified TICKET_SCANNED block onto your Tamper-Proof Travel Chain."
        confirmLabel="Yes, Save & Stamp"
        details={
          draft
            ? [
                {
                  label: 'Route',
                  value: `${draft.originName} → ${draft.destinationName}`,
                },
                { label: 'Operator', value: draft.operator || 'Transit Operator' },
                { label: 'Ticket #', value: draft.ticketCode || 'SCANNED' },
                {
                  label: 'Fare',
                  value: formatMoney(Number(draft.farePhp) || 0, currency),
                },
              ]
            : undefined
        }
      />
    </div>
  );
};
