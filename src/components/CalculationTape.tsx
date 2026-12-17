import { Trash2 } from 'lucide-react';
import { HistoryEntry } from '../utils/calculatorEngine';

interface CalculationTapeProps {
  history: HistoryEntry[];
  onRecallExpression: (entry: HistoryEntry) => void;
  onRecallResult: (entry: HistoryEntry) => void;
  onClearHistory: () => void;
}

const KEYBOARD_SHORTCUTS = [
  { keys: '0 – 9', label: 'Digits' },
  { keys: '+  −  *  /', label: 'Operations' },
  { keys: '.', label: 'Decimal' },
  { keys: '%', label: 'Percentage' },
  { keys: 'Enter / =', label: 'Calculate' },
  { keys: 'Backspace', label: 'Delete last' },
  { keys: 'Esc / C', label: 'All clear' },
];

export function CalculationTape({
  history,
  onRecallExpression,
  onRecallResult,
  onClearHistory,
}: CalculationTapeProps) {
  return (
    <aside
      className="flex flex-col justify-between gap-6 rounded-2xl bg-[#EAEAE3] dark:bg-[#15171D] border border-[#D8D8CF] dark:border-[#242731] p-5 sm:p-6 h-full"
      aria-label="Calculation history and keyboard shortcuts"
    >
      {/* Calculation Tape Section */}
      <div className="flex flex-col min-h-0 flex-1">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#D8D8CF] dark:border-[#242731]">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              Calculation Tape
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Click any entry to reuse its expression or result
            </p>
          </div>
          <button
            type="button"
            onClick={onClearHistory}
            disabled={history.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-35 disabled:pointer-events-none transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear tape</span>
          </button>
        </div>

        {history.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-10 px-4">
            <p className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
              No saved calculations yet
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-[26ch]">
              Results appear live as you type. Press = or Enter to record an equation here.
            </p>
          </div>
        ) : (
          <ul className="calc-scroll flex-1 overflow-y-auto max-h-[280px] lg:max-h-[340px] divide-y divide-[#DCDCD3] dark:divide-[#232630] pr-1 mt-1">
            {history.map((entry) => (
              <li
                key={entry.id}
                className="py-3 flex items-baseline justify-between gap-4 group"
              >
                <button
                  type="button"
                  onClick={() => onRecallExpression(entry)}
                  title="Load full expression"
                  className="text-left font-mono tabular-nums text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors truncate cursor-pointer focus-visible:outline-none focus-visible:underline"
                >
                  {entry.formattedExpression} =
                </button>
                <button
                  type="button"
                  onClick={() => onRecallResult(entry)}
                  title="Use this result"
                  className="font-mono tabular-nums text-base font-semibold text-zinc-900 dark:text-zinc-100 hover:text-orange-600 dark:hover:text-orange-400 transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:underline"
                >
                  {entry.result}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Keyboard Shortcuts Reference */}
      <div className="pt-4 border-t border-[#D8D8CF] dark:border-[#242731]">
        <h3 className="text-xs font-semibold tracking-tight text-zinc-700 dark:text-zinc-300 mb-3">
          Keyboard Controls
        </h3>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
          {KEYBOARD_SHORTCUTS.map((item) => (
            <div
              key={item.keys}
              className="flex items-center justify-between gap-2 min-w-0"
            >
              <dt className="text-zinc-500 dark:text-zinc-400 truncate">
                {item.label}
              </dt>
              <dd className="shrink-0">
                <kbd className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-white dark:bg-[#1E212B] border border-[#D4D4CB] dark:border-[#2C303D] text-zinc-800 dark:text-zinc-200">
                  {item.keys}
                </kbd>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </aside>
  );
}
