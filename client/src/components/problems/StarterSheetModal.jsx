import React, { useState, useEffect, useRef } from 'react';
import { X, Layers, CheckCircle2, Loader2, Sparkles, ArrowRight } from 'lucide-react';
import problemsApi from '../../api/problems.api';
import { STARTER_SHEETS_META } from '../../data/starterSheetsMeta';
import { useFocusTrap } from '../../hooks/useFocusTrap';

/**
 * StarterSheetModal: 1-click importer for curated interview prep sheets
 * (Blind 75, NeetCode Patterns, Striver DP & Graphs) with duplicate protection.
 */
export default function StarterSheetModal({
  isOpen,
  initialSheetId = '',
  onClose,
  onImported,
}) {
  const [sheets, setSheets] = useState(STARTER_SHEETS_META);
  const [importingId, setImportingId] = useState('');
  const [error, setError] = useState('');
  const dialogRef = useRef(null);

  useFocusTrap(dialogRef, isOpen);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setError('');

    problemsApi
      .getStarterSheets()
      .then((res) => {
        if (active && Array.isArray(res?.data?.sheets) && res.data.sheets.length > 0) {
          setSheets(res.data.sheets);
        }
      })
      .catch(() => {
        // Fallback smoothly to static metadata if offline/transient
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e) => {
      if (e.key === 'Escape' && !importingId) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, importingId, onClose]);

  if (!isOpen) return null;

  const handleImport = async (sheetId) => {
    if (importingId) return;
    setImportingId(sheetId);
    setError('');
    try {
      const res = await problemsApi.importStarterSheet(sheetId);
      const result = res?.data;
      if (onImported) {
        await onImported(result);
      }
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to import starter sheet right now.');
    } finally {
      setImportingId('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs"
      onClick={() => !importingId && onClose()}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="starter-sheets-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl border border-line bg-surface text-text shadow-elevated overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-accent/15 border border-accent/30 text-accent flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 id="starter-sheets-title" className="text-base font-bold text-text truncate">
                Curated Starter Sheets
              </h2>
              <p className="text-xs text-text-secondary truncate">
                1-click import with automatic duplicate skipping.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => !importingId && onClose()}
            disabled={Boolean(importingId)}
            aria-label="Close starter sheets dialog"
            className="p-1.5 rounded-lg text-text-secondary hover:text-text hover:bg-surface-hover transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5">
          {error && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-xl bg-danger/10 border border-danger/30 text-xs text-danger"
            >
              {error}
            </div>
          )}

          {sheets.map((sheet) => {
            const isHighlighted = initialSheetId && initialSheetId === sheet.id;
            const isBusy = importingId === sheet.id;
            return (
              <div
                key={sheet.id}
                className={`rounded-xl border p-4 transition-colors space-y-3 ${
                  isHighlighted
                    ? 'border-accent bg-accent/5'
                    : 'border-line bg-surface-2/40 hover:bg-surface-2/70'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-text">{sheet.name}</h3>
                      {isHighlighted && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-accent/15 text-accent text-[10px] font-mono font-semibold">
                          <Sparkles className="w-3 h-3" /> Selected
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-text-secondary leading-relaxed">
                      {sheet.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleImport(sheet.id)}
                    disabled={Boolean(importingId)}
                    className="h-9 px-3.5 rounded-lg bg-[#c2410c] hover:bg-[#9a3412] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    {isBusy ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Importing...</span>
                      </>
                    ) : (
                      <>
                        <span>Import {sheet.count} Problems</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line/60 text-[11px] font-mono text-text-secondary">
                  <div className="flex flex-wrap gap-1.5">
                    {Array.isArray(sheet.topics) &&
                      sheet.topics.slice(0, 4).map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded border border-line bg-surface text-text-secondary"
                        >
                          {t}
                        </span>
                      ))}
                  </div>
                  {sheet.difficulties && (
                    <span>
                      {sheet.difficulties.easy}E · {sheet.difficulties.medium}M ·{' '}
                      {sheet.difficulties.hard}H
                    </span>
                  )}
                </div>

                {Array.isArray(sheet.previewTitles) && sheet.previewTitles.length > 0 && (
                  <div className="flex items-center gap-1.5 text-[11px] text-text-secondary truncate">
                    <CheckCircle2 className="w-3.5 h-3.5 text-easy shrink-0" />
                    <span className="truncate">
                      Includes: {sheet.previewTitles.join(', ')} &amp; more
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
