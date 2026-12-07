import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Code2,
  Sparkles,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import {
  highlightJavaCode,
  DEFAULT_JAVA_TEMPLATE,
  APPROACH_OPTIONS,
} from '../../utils/javaCodeHighlighter';
import CopyButton from './CopyButton';

export { highlightJavaCode, DEFAULT_JAVA_TEMPLATE, APPROACH_OPTIONS };


/**
 * JavaCodeEditor Component
 *
 * Provides a full LeetCode / VS Code style editing experience with:
 * - Syntax highlighting (Java keywords, types, strings, comments)
 * - Line numbers gutter synchronized on scroll
 * - Tab key indentation and auto-indent preservation on Enter
 * - Approach selector pill buttons
 * - Copy to clipboard with visual feedback
 * - Expand / Fullscreen toggle
 */
export default function JavaCodeEditor({
  value = '',
  onChange,
  approach = 'optimal',
  onApproachChange,
  readOnly = false,
  minHeight = '240px',
  maxHeight = '420px',
  label = 'Java Solution Code',
  allowApproachSelection = true,
  problemTitle,
}) {
  const [pendingConfirm, setPendingConfirm] = useState(null);
  const [activeLine, setActiveLine] = useState(1);
  const [activeCol, setActiveCol] = useState(1);
  const [isExpanded, setIsExpanded] = useState(false);
  const [canScrollVertically, setCanScrollVertically] = useState(false);

  useEffect(() => {
    if (!pendingConfirm) return undefined;
    const timer = setTimeout(() => setPendingConfirm(null), 3000);
    return () => clearTimeout(timer);
  }, [pendingConfirm]);

  useEffect(() => {
    setPendingConfirm(null);
  }, [value]);

  const textareaRef = useRef(null);
  const preRef = useRef(null);
  const readOnlyRef = useRef(null);
  const lineGutterRef = useRef(null);
  const wheelRemainderRef = useRef(0);

  // Split lines for line numbers
  const lines = useMemo(() => {
    const code = value || '';
    const split = code.split('\n');
    return split.length > 0 ? split : [''];
  }, [value]);

  const lineCount = lines.length;
  const charCount = (value || '').length;

  // Highlighted HTML output
  const highlightedHtml = useMemo(() => {
    return highlightJavaCode(value || '');
  }, [value]);

  // Measure whether code content actually overflows the editor vertically.
  // When it does not overflow, keep overflow-y: hidden so wheel, trackpad,
  // and touch swipes natively chain to the enclosing modal or page without trapping.
  useEffect(() => {
    const measureOverflow = () => {
      const target = readOnly ? readOnlyRef.current : textareaRef.current;
      if (!target) {
        setCanScrollVertically(false);
        return;
      }
      setCanScrollVertically(target.scrollHeight > target.clientHeight + 2);
    };
    measureOverflow();
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', measureOverflow);
      return () => window.removeEventListener('resize', measureOverflow);
    }
  }, [value, readOnly, isExpanded, minHeight, maxHeight]);

  // Synchronize scrolling between textarea, highlight layer, and line number gutter
  const handleScroll = (e) => {
    const { scrollTop, scrollLeft } = e.target;
    if (preRef.current) {
      preRef.current.scrollTop = scrollTop;
      preRef.current.scrollLeft = scrollLeft;
    }
    if (lineGutterRef.current) {
      lineGutterRef.current.scrollTop = scrollTop;
    }
  };

  // Close fullscreen mode safely on Escape without dismissing enclosing modal
  useEffect(() => {
    if (!isExpanded || typeof window === 'undefined') return undefined;
    const onEscape = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setIsExpanded(false);
      }
    };
    window.addEventListener('keydown', onEscape, true);
    return () => window.removeEventListener('keydown', onEscape, true);
  }, [isExpanded]);

  // Track active line & column from cursor position
  const updateActiveLine = () => {
    if (!textareaRef.current) return;
    const { selectionStart, value: text } = textareaRef.current;
    const textBeforeCursor = text.substring(0, selectionStart);
    const linesBefore = textBeforeCursor.split('\n');
    setActiveLine(linesBefore.length);
    setActiveCol((linesBefore[linesBefore.length - 1]?.length || 0) + 1);
  };

  // Keyboard ergonomics: Tab indentation, auto-indent on Enter
  const handleKeyDown = (e) => {
    if (readOnly) return;

    // 1. Handle Tab Key
    if (e.key === 'Tab') {
      e.preventDefault();
      const textarea = textareaRef.current;
      if (!textarea) return;

      const { selectionStart, selectionEnd, value: currentVal } = textarea;
      const tabSpaces = '    '; // 4 spaces for standard Java style

      if (e.shiftKey) {
        // Shift + Tab: unindent current line up to 4 leading spaces regardless of cursor column
        const lastNewLine = currentVal.lastIndexOf('\n', selectionStart - 1);
        const lineStart = lastNewLine === -1 ? 0 : lastNewLine + 1;
        const lineAfterStart = currentVal.substring(lineStart);
        const leadingMatch = lineAfterStart.match(/^ {1,4}/);

        if (leadingMatch) {
          const removeLen = leadingMatch[0].length;
          const nextVal =
            currentVal.substring(0, lineStart) +
            currentVal.substring(lineStart + removeLen);
          onChange && onChange(nextVal);
          setTimeout(() => {
            const nextStart = Math.max(lineStart, selectionStart - removeLen);
            const nextEnd = Math.max(nextStart, selectionEnd - removeLen);
            textarea.selectionStart = nextStart;
            textarea.selectionEnd = nextEnd;
            updateActiveLine();
          }, 0);
        }
      } else {
        // Tab: insert 4 spaces
        const nextVal =
          currentVal.substring(0, selectionStart) +
          tabSpaces +
          currentVal.substring(selectionEnd);
        onChange && onChange(nextVal);
        setTimeout(() => {
          textarea.selectionStart = textarea.selectionEnd =
            selectionStart + tabSpaces.length;
          updateActiveLine();
        }, 0);
      }
      return;
    }

    // 2. Handle Enter Key (Preserve indent & auto-indent after '{')
    if (e.key === 'Enter') {
      const textarea = textareaRef.current;
      if (!textarea) return;

      const { selectionStart, value: currentVal } = textarea;
      const lastNewLine = currentVal.lastIndexOf('\n', selectionStart - 1);
      const lineStart = lastNewLine === -1 ? 0 : lastNewLine + 1;
      const currentLine = currentVal.substring(lineStart, selectionStart);

      // Match leading whitespace
      const matchIndent = currentLine.match(/^(\s*)/);
      let indent = matchIndent ? matchIndent[1] : '';

      // If line ends with '{', increase indent
      if (currentLine.trim().endsWith('{')) {
        indent += '    ';
      }

      if (indent.length > 0) {
        e.preventDefault();
        const nextVal =
          currentVal.substring(0, selectionStart) +
          '\n' +
          indent +
          currentVal.substring(selectionStart);
        onChange && onChange(nextVal);
        setTimeout(() => {
          textarea.selectionStart = textarea.selectionEnd =
            selectionStart + 1 + indent.length;
          updateActiveLine();
        }, 0);
      }
    }
  };

  // Load starter template (two-tap confirmation when code is non-empty)
  const handleLoadTemplate = () => {
    if (value && value.trim().length > 0 && pendingConfirm !== 'template') {
      setPendingConfirm('template');
      return;
    }
    setPendingConfirm(null);
    onChange && onChange(DEFAULT_JAVA_TEMPLATE);
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  // Normalize wheel delta (supports pixels, lines, pages, and fractional trackpads)
  const normalizeWheelDeltaPx = (e, referenceHeight = 320) => {
    let delta = e.deltaY || 0;
    if (e.deltaMode === 1) delta *= 20;
    else if (e.deltaMode === 2) delta *= referenceHeight;
    return delta;
  };

  // Walk DOM ancestors to find the nearest actually-scrollable container (or window fallback)
  const scrollEnclosingContainer = (startNode, deltaPx) => {
    if (!startNode || typeof window === 'undefined' || !deltaPx) return;
    wheelRemainderRef.current += deltaPx;
    const step =
      wheelRemainderRef.current > 0
        ? Math.floor(wheelRemainderRef.current)
        : Math.ceil(wheelRemainderRef.current);
    if (step === 0) return;
    wheelRemainderRef.current -= step;

    let curr = startNode.parentElement;
    while (curr && curr !== document.body && curr !== document.documentElement) {
      const style = window.getComputedStyle(curr);
      const oy = style.overflowY;
      if (
        (oy === 'auto' || oy === 'scroll' || oy === 'overlay') &&
        curr.scrollHeight > curr.clientHeight + 2
      ) {
        const prevTop = curr.scrollTop;
        curr.scrollTop = prevTop + step;
        if (curr.scrollTop !== prevTop) return;
      }
      curr = curr.parentElement;
    }
    window.scrollBy({ top: step, behavior: 'auto' });
  };

  // Unified wheel forwarding across the entire JavaCodeEditor surface (header, gutter, code, footer):
  // - If code pane itself is vertically scrollable and not at edge, let native editor scroll happen.
  // - Otherwise (short code, non-scrollable sub-regions, or boundary), seamlessly scroll the modal/page.
  const handleContainerWheel = (e) => {
    if (isExpanded || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    const scrollTarget = readOnly ? readOnlyRef.current : textareaRef.current;
    const referenceH = scrollTarget?.clientHeight || 320;
    const deltaPx = normalizeWheelDeltaPx(e, referenceH);

    const hoveredInsideCode =
      scrollTarget && e.target instanceof Node && (scrollTarget === e.target || scrollTarget.contains(e.target));

    if (hoveredInsideCode && scrollTarget) {
      const scrollable = scrollTarget.scrollHeight > scrollTarget.clientHeight + 2;
      if (scrollable) {
        const atTop = scrollTarget.scrollTop <= 0 && deltaPx < 0;
        const atBottom =
          scrollTarget.scrollTop + scrollTarget.clientHeight >= scrollTarget.scrollHeight - 2 && deltaPx > 0;
        if (!atTop && !atBottom) {
          return; // Native scrolling handles internal editor scrolling cleanly
        }
      }
    }

    scrollEnclosingContainer(e.currentTarget, deltaPx);
  };

  // Clear code (two-tap confirmation when code is non-empty)
  const handleClear = () => {
    if (!value || value.trim().length === 0) return;
    if (pendingConfirm !== 'clear') {
      setPendingConfirm('clear');
      return;
    }
    setPendingConfirm(null);
    onChange && onChange('');
  };

  const selectedApproach =
    APPROACH_OPTIONS.find((opt) => opt.value === approach) || APPROACH_OPTIONS[0];

  const parsePx = (val, fallback) => {
    const n = parseInt(val, 10);
    return Number.isFinite(n) ? n : fallback;
  };
  const minPx = parsePx(minHeight, 160);
  const maxPx = parsePx(maxHeight, 340);
  const computedHeightPx = Math.min(maxPx, Math.max(minPx, lineCount * 20 + 36));

  return (
    <div
      data-lenis-prevent={canScrollVertically || isExpanded ? 'true' : undefined}
      onWheel={handleContainerWheel}
      className={`rounded-xl border border-[#30363d] bg-[#0d1117] text-[#e6edf3] shadow-xl overflow-hidden flex flex-col transition-all duration-200 max-w-full ${isExpanded ? 'fixed inset-2 sm:inset-4 z-50 shadow-2xl max-h-none' : ''
        }`}
    >
      {/* 1. Editor Top Navigation Bar */}
      <div className="flex flex-col gap-2 px-3 sm:px-3.5 py-2.5 bg-[#161b22] border-b border-[#30363d] select-none">
        {/* Top sub-row: Language badge on left, action controls on right */}
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            {/* Language Indicator */}
            <div className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-md bg-[#21262d] border border-[#30363d] text-xs font-mono font-medium text-amber-300 shadow-xs whitespace-nowrap shrink-0">
              <Code2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Java</span>
              <span className="text-[10px] text-zinc-400 font-sans font-normal ml-0.5 hidden sm:inline">
                JDK 17/21
              </span>
            </div>

            {!allowApproachSelection && (
              <div
                className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-0.5 rounded-md text-[11px] sm:text-xs font-medium border truncate ${selectedApproach.badgeClass}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${selectedApproach.dotClass}`} />
                <span className="truncate">{selectedApproach.label}</span>
              </div>
            )}
          </div>

          {/* Action Controls */}
          <div className="flex items-center gap-1 sm:gap-1.5 text-xs text-zinc-400 shrink-0">
            {/* Metrics */}
            <span className="text-[11px] font-mono text-zinc-400 hidden lg:inline px-1.5">
              {lineCount} {lineCount === 1 ? 'line' : 'lines'} · {charCount} chars
            </span>

            {!readOnly && (
              <>
                {/* Load Template */}
                <button
                  type="button"
                  onClick={handleLoadTemplate}
                  title={
                    pendingConfirm === 'template'
                      ? 'Click again to replace current code with template'
                      : 'Load clean Java solution boilerplate'
                  }
                  className={`px-2 py-1 text-[11px] font-mono rounded border transition-colors inline-flex items-center gap-1 shrink-0 ${
                    pendingConfirm === 'template'
                      ? 'text-amber-300 bg-amber-500/15 border-amber-500/40'
                      : 'text-zinc-300 hover:text-zinc-100 bg-[#21262d] hover:bg-[#30363d] border-[#30363d]'
                  }`}
                >
                  <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                  <span className={pendingConfirm === 'template' ? 'inline' : 'hidden sm:inline'}>
                    {pendingConfirm === 'template' ? 'Replace?' : 'Template'}
                  </span>
                </button>

                {/* Clear */}
                {charCount > 0 && (
                  <button
                    type="button"
                    onClick={handleClear}
                    title={pendingConfirm === 'clear' ? 'Click again to clear code' : 'Clear code'}
                    className={`px-2 py-1 text-[11px] font-mono rounded border transition-colors shrink-0 ${
                      pendingConfirm === 'clear'
                        ? 'text-rose-400 bg-rose-500/15 border-rose-500/40 font-semibold'
                        : 'text-zinc-300 hover:text-rose-400 bg-[#21262d] hover:bg-rose-500/15 border-[#30363d]'
                    }`}
                  >
                    {pendingConfirm === 'clear' ? 'Confirm?' : 'Clear'}
                  </button>
                )}
              </>
            )}

            {/* Morphing Animated Copy Button */}
            <CopyButton
              text={value}
              label="Copy"
              copiedLabel="Copied!"
              disabled={charCount === 0}
              className="!px-2 sm:!px-2.5 !py-1 !text-[11px] !bg-[#21262d] hover:!bg-[#30363d] !text-zinc-300 hover:!text-white !border-[#30363d] shrink-0"
            />

            {/* Expand / Minimize Toggle */}
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              title={isExpanded ? 'Exit full screen' : 'Full screen editor'}
              aria-label={isExpanded ? 'Exit full screen' : 'Full screen editor'}
              className="p-1 text-zinc-300 hover:text-zinc-100 bg-[#21262d] hover:bg-[#30363d] rounded border border-[#30363d] transition-colors shrink-0"
            >
              {isExpanded ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Approach Selector row: cleanly wraps on narrow mobile viewports with zero clipping */}
        {allowApproachSelection && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-[#30363d]/70 min-w-0">
            <span className="text-[10px] sm:text-[11px] font-mono text-zinc-400 hidden sm:inline shrink-0">
              Approach:
            </span>
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1 p-0.5 bg-[#0d1117] rounded-lg border border-[#30363d] w-full sm:w-auto">
              {APPROACH_OPTIONS.map((opt) => {
                const isCur = approach === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onApproachChange && onApproachChange(opt.value)}
                    title={opt.description}
                    className={`justify-center px-2 py-1 text-[10.5px] sm:text-[11px] font-medium rounded-md transition-all duration-150 inline-flex items-center gap-1 whitespace-nowrap ${isCur
                        ? `${opt.badgeClass} border shadow-xs font-semibold`
                        : 'text-zinc-300 hover:text-zinc-100 hover:bg-[#21262d]'
                      }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${opt.dotClass}`} />
                    <span>{opt.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 2. Code Area with Line Numbers Gutter */}
      <div
        className="relative flex overflow-hidden font-mono text-xs"
        style={{
          height: isExpanded ? 'calc(100dvh - 180px)' : `${computedHeightPx}px`,
          minHeight: isExpanded ? 'calc(100dvh - 180px)' : minHeight,
          maxHeight: isExpanded ? 'calc(100dvh - 180px)' : maxHeight,
        }}
      >
        {/* Line Numbers Gutter */}
        <div
          ref={lineGutterRef}
          aria-hidden="true"
          className="w-9 sm:w-12 bg-[#0d1117] border-r border-[#30363d] select-none overflow-hidden shrink-0 pt-3 pb-6 text-right pr-2 sm:pr-2.5 leading-[20px]"
        >
          {lines.map((_, idx) => {
            const lineNum = idx + 1;
            const isCur = lineNum === activeLine;
            return (
              <div
                key={lineNum}
                className={`font-mono text-[10.5px] sm:text-[11px] h-[20px] leading-[20px] transition-colors ${isCur
                    ? 'text-amber-400 font-bold drop-shadow-[0_0_6px_rgba(251,191,36,0.5)]'
                    : 'text-zinc-500'
                  }`}
              >
                {lineNum}
              </div>
            );
          })}
        </div>

        {/* Code Container: Overlayed Textarea & Syntax-Highlighted Layer */}
        <div className="relative flex-1 overflow-hidden bg-[#0a0d14] text-[#e6edf3]">
          {!readOnly ? (
            <>
              {/* Syntax Highlighted Background Layer */}
              <pre
                ref={preRef}
                aria-hidden="true"
                className="absolute inset-0 p-3 m-0 overflow-hidden font-mono text-[11.5px] sm:text-xs leading-[20px] text-[#e6edf3] whitespace-pre pointer-events-none select-none tab-size-4"
                dangerouslySetInnerHTML={{
                  __html: highlightedHtml + (value?.endsWith('\n') ? ' ' : ''),
                }}
              />

              {/* Editable Transparent Textarea (Top Layer) */}
              <textarea
                ref={textareaRef}
                aria-label="Java solution code editor"
                value={value}
                onChange={(e) => {
                  onChange && onChange(e.target.value);
                  updateActiveLine();
                }}
                onScroll={handleScroll}
                onKeyDown={handleKeyDown}
                onClick={updateActiveLine}
                onKeyUp={updateActiveLine}
                placeholder={`// Write or paste your Java code here...\n// e.g. class Solution {\n//     public int solve(...) {\n//     }\n// }`}
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                autoCorrect="off"
                className={`absolute inset-0 p-3 m-0 w-full h-full font-mono text-[11.5px] sm:text-xs leading-[20px] whitespace-pre bg-transparent text-transparent caret-amber-400 resize-none border-0 outline-none focus:ring-0 selection:bg-indigo-500/30 selection:text-transparent placeholder:text-slate-500/50 tab-size-4 overflow-x-auto ${canScrollVertically ? 'overflow-y-auto' : 'overflow-y-hidden touch-pan-y'
                  }`}
              />
            </>
          ) : (
            /* Read-only interactive scroll wrapper */
            <div
              ref={readOnlyRef}
              onScroll={handleScroll}
              className={`absolute inset-0 p-3 m-0 font-mono text-[11.5px] sm:text-xs leading-[20px] text-[#e6edf3] whitespace-pre tab-size-4 select-text overflow-x-auto ${canScrollVertically ? 'overflow-y-auto' : 'overflow-y-hidden touch-pan-y'
                }`}
            >
              <pre
                className="m-0 p-0 font-mono text-[11.5px] sm:text-xs leading-[20px] text-[#e6edf3]"
                dangerouslySetInnerHTML={{ __html: highlightedHtml }}
              />
            </div>
          )}
        </div>
      </div>

      {/* 3. Bottom Status Bar */}
      <div className="flex items-center justify-between px-3 sm:px-3.5 py-1.5 bg-[#161b22] border-t border-[#30363d] text-[10px] text-zinc-400 font-mono select-none">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <span className="flex items-center gap-1 text-emerald-400 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>Ready</span>
          </span>
          <span className="hidden sm:inline">·</span>
          <span className="hidden sm:inline">UTF-8</span>
          <span className="hidden sm:inline">·</span>
          <span className="hidden sm:inline">Spaces: 4</span>
          <span className="inline sm:hidden truncate">
            · {lineCount}L · {charCount}c
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span>Ln {activeLine}, Col {activeCol}</span>
        </div>
      </div>
    </div>
  );
}
