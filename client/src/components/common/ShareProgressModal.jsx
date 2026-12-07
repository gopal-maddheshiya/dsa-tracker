import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  X,
  Download,
  Copy,
  Check,
  Share2,
  Sun,
  Moon,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import {
  renderProgressCard,
  buildTwitterShareUrl,
  buildLinkedInShareUrl,
} from '../../lib/shareCardCanvas.js';
import { useTheme } from '../../context/ThemeContext';

/**
 * ShareProgressModal: Live Canvas PNG generator + social share dialog
 * enabling users to export crisp branded progress cards from Profile or Dashboard.
 */
export default function ShareProgressModal({ isOpen, onClose, cardStats = {} }) {
  const { theme: appTheme } = useTheme();
  const [cardTheme, setCardTheme] = useState(appTheme === 'light' ? 'light' : 'dark');
  const [includeIdentity, setIncludeIdentity] = useState(true);
  const [preview, setPreview] = useState({ dataUrl: '', blob: null, rendering: true, error: '' });
  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      setCardTheme(appTheme === 'light' ? 'light' : 'dark');
      setCopied(false);
      setStatusMessage('');
    }
  }, [isOpen, appTheme]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  const regenerateCard = useCallback(async () => {
    setPreview((p) => ({ ...p, rendering: true, error: '' }));
    try {
      const result = await renderProgressCard({
        ...cardStats,
        theme: cardTheme,
        includeIdentity,
      });
      setPreview({ dataUrl: result.dataUrl, blob: result.blob, rendering: false, error: '' });
    } catch {
      setPreview({
        dataUrl: '',
        blob: null,
        rendering: false,
        error: 'Unable to render progress card in this browser.',
      });
    }
  }, [cardStats, cardTheme, includeIdentity]);

  useEffect(() => {
    if (isOpen) {
      regenerateCard();
    }
  }, [isOpen, regenerateCard]);

  if (!isOpen) return null;

  const handleDownload = () => {
    if (!preview.dataUrl) return;
    const link = document.createElement('a');
    link.href = preview.dataUrl;
    link.download = `dsa-tracker-progress-${new Date().toISOString().slice(0, 10)}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setStatusMessage('Progress card PNG downloaded.');
  };

  const handleCopyImage = async () => {
    if (!preview.blob) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && typeof window.ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': preview.blob })]);
        setCopied(true);
        setStatusMessage('Card PNG copied to clipboard.');
        if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
        copyTimerRef.current = setTimeout(() => setCopied(false), 2500);
        return;
      }
      throw new Error('Clipboard image not supported');
    } catch {
      handleDownload();
      setStatusMessage('Clipboard image unsupported in this browser — downloaded PNG instead.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-progress-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-line bg-surface text-text shadow-elevated overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-accent/15 border border-accent/30 text-accent flex items-center justify-center shrink-0">
              <Share2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 id="share-progress-title" className="text-base font-bold text-text truncate">
                Share Progress Card
              </h2>
              <p className="text-xs text-text-secondary truncate">
                Export a high-res PNG snapshot for LinkedIn, X, or your GitHub README.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="p-1.5 rounded-lg text-text-secondary hover:text-text hover:bg-surface-hover transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* Card Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl border border-line bg-surface-2 text-xs font-mono">
              <button
                type="button"
                onClick={() => setCardTheme('dark')}
                className={`h-7 px-2.5 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  cardTheme === 'dark'
                    ? 'bg-surface text-text font-semibold shadow-xs'
                    : 'text-text-secondary hover:text-text'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Dark</span>
              </button>
              <button
                type="button"
                onClick={() => setCardTheme('light')}
                className={`h-7 px-2.5 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  cardTheme === 'light'
                    ? 'bg-surface text-text font-semibold shadow-xs'
                    : 'text-text-secondary hover:text-text'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Light</span>
              </button>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-text-secondary cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeIdentity}
                onChange={(e) => setIncludeIdentity(e.target.checked)}
                className="rounded border-line text-accent focus:ring-accent"
              />
              <span>Include name, role &amp; handles</span>
            </label>
          </div>

          {/* Card Image Preview */}
          <div className="rounded-xl border border-line bg-bg overflow-hidden aspect-[1200/630] flex items-center justify-center relative">
            {preview.rendering ? (
              <div className="flex items-center gap-2 text-xs font-mono text-text-secondary">
                <Loader2 className="w-4 h-4 animate-spin text-accent" />
                <span>Rendering progress card...</span>
              </div>
            ) : preview.error || !preview.dataUrl ? (
              <div className="flex flex-col items-center gap-2.5 px-4 text-center">
                <p className="text-xs font-mono text-text-secondary">
                  {preview.error || 'Could not preview progress card.'}
                </p>
                <button
                  type="button"
                  onClick={regenerateCard}
                  className="h-8 px-3 rounded-lg border border-line bg-surface-2 hover:bg-surface-hover text-xs font-mono text-text transition-colors cursor-pointer"
                >
                  Retry Render
                </button>
              </div>
            ) : (
              <img
                src={preview.dataUrl}
                alt="Shareable DSA Tracker progress card preview"
                className="w-full h-full object-contain block"
              />
            )}
          </div>

          {statusMessage && (
            <p role="status" className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
              {statusMessage}
            </p>
          )}

          {/* Export & Social Share Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownload}
                disabled={!preview.dataUrl}
                className="h-9 px-4 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PNG</span>
              </button>

              <button
                type="button"
                onClick={handleCopyImage}
                disabled={!preview.blob}
                className="h-9 px-3.5 rounded-xl border border-line bg-surface-2 hover:bg-surface-hover text-text text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-easy" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy Image'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <a
                href={buildTwitterShareUrl(cardStats)}
                target="_blank"
                rel="noreferrer"
                className="h-9 px-3 rounded-xl border border-line bg-surface-2 hover:bg-surface-hover text-text-secondary hover:text-text text-xs font-mono inline-flex items-center gap-1.5 transition-colors"
              >
                <span>Post on X</span>
                <ExternalLink className="w-3 h-3" />
              </a>

              <a
                href={buildLinkedInShareUrl()}
                target="_blank"
                rel="noreferrer"
                className="h-9 px-3 rounded-xl border border-line bg-surface-2 hover:bg-surface-hover text-text-secondary hover:text-text text-xs font-mono inline-flex items-center gap-1.5 transition-colors"
              >
                <span>LinkedIn</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
