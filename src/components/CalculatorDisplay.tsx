import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Copy } from 'lucide-react';

interface CalculatorDisplayProps {
  expressionDisplay: string;
  resultDisplay: string;
  isLivePreview: boolean;
  isCommitted: boolean;
  error?: string;
}

export function CalculatorDisplay({
  expressionDisplay,
  resultDisplay,
  isLivePreview,
  isCommitted,
  error,
}: CalculatorDisplayProps) {
  const exprScrollRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  // Keep the newest typed characters visible at the right edge
  useEffect(() => {
    const el = exprScrollRef.current;
    if (el) {
      el.scrollLeft = el.scrollWidth;
    }
  }, [expressionDisplay]);

  const handleCopy = async () => {
    if (error || !resultDisplay) return;
    const cleanForClipboard = resultDisplay.replace(/,/g, '').replace(/−/g, '-');
    try {
      await navigator.clipboard.writeText(cleanForClipboard);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  // Scale main numeral size gracefully for long numbers so nothing clips
  const resultLen = resultDisplay.length;
  const resultSizeClass = error
    ? 'text-xl sm:text-2xl font-medium'
    : resultLen > 14
      ? 'text-2xl sm:text-[1.75rem]'
      : resultLen > 10
        ? 'text-3xl sm:text-[2.25rem]'
        : 'text-4xl sm:text-[2.85rem]';

  return (
    <div
      className="relative rounded-2xl bg-[#E8E8E1] dark:bg-[#101216] border border-[#D4D4CB] dark:border-[#242731] px-5 pt-4 pb-5 shadow-inner"
      role="region"
      aria-label="Calculator display"
    >
      {/* Top Utility Row: Mode label + Copy action */}
      <div className="flex items-center justify-between gap-4 mb-3">
        <span className="text-xs font-medium tracking-tight text-zinc-500 dark:text-zinc-400 select-none">
          {error
            ? 'Input error'
            : isCommitted
              ? 'Result'
              : isLivePreview
                ? 'Live preview'
                : 'Ready'}
        </span>

        <button
          type="button"
          onClick={handleCopy}
          disabled={Boolean(error)}
          aria-label={copied ? 'Copied result' : 'Copy result to clipboard'}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-40 disabled:pointer-events-none transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 whitespace-nowrap shrink-0"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Expression Input Line */}
      <div
        ref={exprScrollRef}
        className="calc-scroll w-full overflow-x-auto overflow-y-hidden text-right whitespace-nowrap min-h-[28px] mb-1.5"
        aria-label="Current expression"
      >
        <span className="font-mono tabular-nums text-base sm:text-lg text-zinc-600 dark:text-zinc-400 tracking-tight">
          {expressionDisplay ? (
            <>
              {expressionDisplay}
              {isCommitted ? ' =' : ''}
            </>
          ) : (
            <span className="opacity-40">0</span>
          )}
        </span>
      </div>

      {/* Primary Real-Time Result Line */}
      <div
        className="flex items-baseline justify-end gap-2.5 min-h-[54px] sm:min-h-[60px]"
        aria-live="polite"
        aria-atomic="true"
      >
        {error ? (
          <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400">
            <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className={`font-mono tracking-tight ${resultSizeClass}`}>
              {resultDisplay}
            </span>
          </div>
        ) : (
          <div className="flex items-baseline justify-end gap-2 w-full overflow-hidden">
            {isLivePreview && !isCommitted && (
              <span
                className="font-mono text-xl sm:text-2xl text-zinc-400 dark:text-zinc-500 select-none shrink-0"
                aria-hidden="true"
              >
                =
              </span>
            )}
            <output
              className={`font-mono tabular-nums font-semibold tracking-tight leading-none truncate transition-colors duration-150 ${resultSizeClass} ${
                isCommitted
                  ? 'text-zinc-950 dark:text-white'
                  : isLivePreview
                    ? 'text-zinc-800 dark:text-zinc-100'
                    : 'text-zinc-900 dark:text-zinc-50'
              }`}
            >
              {resultDisplay}
            </output>
          </div>
        )}
      </div>
    </div>
  );
}
