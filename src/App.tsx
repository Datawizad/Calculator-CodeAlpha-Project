import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { CalculationTape } from './components/CalculationTape';
import { CalculatorDisplay } from './components/CalculatorDisplay';
import { CalculatorKeypad, KeypadButtonConfig } from './components/CalculatorKeypad';
import {
  cleanFloat,
  evaluateExpression,
  formatExpressionForDisplay,
  getTrailingNumberSpan,
  hasOperation,
  HistoryEntry,
  isOperator,
  Operator,
} from './utils/calculatorEngine';

const HISTORY_STORAGE_KEY = 'calculex_history_v1';
const THEME_STORAGE_KEY = 'calculex_theme_v1';

type ThemeMode = 'light' | 'dark';

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Fallback to light
  }
  return 'light';
}

function getInitialHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [expression, setExpression] = useState<string>('');
  const [committedDisplayExpr, setCommittedDisplayExpr] = useState<string>('');
  const [isCommitted, setIsCommitted] = useState<boolean>(false);
  const [history, setHistory] = useState<HistoryEntry[]>(getInitialHistory);
  const [pressedKeyId, setPressedKeyId] = useState<string | null>(null);

  const pressTimerRef = useRef<number | null>(null);

  // Sync Tailwind .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  // Persist calculation tape
  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage errors
    }
  }, [history]);

  // Real-time evaluation as the user types
  const liveEval = useMemo(
    () => evaluateExpression(expression, { allowTrailingOperator: true }),
    [expression]
  );

  // Active trailing operator for button highlight
  const activeOperator: Operator | null = useMemo(() => {
    if (!expression || isCommitted) return null;
    const last = expression[expression.length - 1];
    return isOperator(last) ? last : null;
  }, [expression, isCommitted]);

  const triggerKeyFeedback = useCallback((keyId: string) => {
    setPressedKeyId(keyId);
    if (pressTimerRef.current !== null) {
      window.clearTimeout(pressTimerRef.current);
    }
    pressTimerRef.current = window.setTimeout(() => {
      setPressedKeyId(null);
    }, 130);
  }, []);

  const handleAction = useCallback(
    (action: KeypadButtonConfig['action']) => {
      switch (action.type) {
        case 'clear': {
          setExpression('');
          setCommittedDisplayExpr('');
          setIsCommitted(false);
          break;
        }

        case 'digit': {
          const digit = action.value;
          if (isCommitted) {
            setExpression(digit);
            setCommittedDisplayExpr('');
            setIsCommitted(false);
            return;
          }

          setExpression((prev) => {
            if (!prev) return digit;
            if (prev.endsWith('%')) {
              return `${prev}*${digit}`;
            }
            const span = getTrailingNumberSpan(prev);
            if (span) {
              // Normalize leading zero (e.g. "0" -> "5", "-0" -> "-5")
              if (span.number === '0') {
                return `${span.prefix}${digit}`;
              }
              if (span.number === '-0') {
                return `${span.prefix}-${digit}`;
              }
            }
            return `${prev}${digit}`;
          });
          break;
        }

        case 'decimal': {
          if (isCommitted) {
            setExpression('0.');
            setCommittedDisplayExpr('');
            setIsCommitted(false);
            return;
          }

          setExpression((prev) => {
            if (!prev) return '0.';
            if (isOperator(prev[prev.length - 1])) {
              return `${prev}0.`;
            }
            if (prev.endsWith('%')) {
              return `${prev}*0.`;
            }
            const span = getTrailingNumberSpan(prev);
            if (span && span.number.includes('.')) {
              return prev;
            }
            return `${prev}.`;
          });
          break;
        }

        case 'operator': {
          const op = action.op;
          if (isCommitted) {
            // Continue calculation from committed result
            if (!liveEval.ok || liveEval.value === null) {
              setExpression(`0${op}`);
            } else {
              setExpression(`${cleanFloat(liveEval.value)}${op}`);
            }
            setCommittedDisplayExpr('');
            setIsCommitted(false);
            return;
          }

          setExpression((prev) => {
            if (!prev) return `0${op}`;
            const last = prev[prev.length - 1];
            if (isOperator(last)) {
              return `${prev.slice(0, -1)}${op}`;
            }
            if (last === '.') {
              return `${prev}0${op}`;
            }
            return `${prev}${op}`;
          });
          break;
        }

        case 'percent': {
          if (isCommitted) {
            if (liveEval.ok && liveEval.value !== null) {
              const pctVal = cleanFloat(liveEval.value / 100);
              setExpression(String(pctVal));
              setCommittedDisplayExpr('');
              setIsCommitted(false);
            }
            return;
          }

          setExpression((prev) => {
            if (!prev) return prev;
            const last = prev[prev.length - 1];
            if (isOperator(last) || last === '%' || last === '.') {
              return prev;
            }
            return `${prev}%`;
          });
          break;
        }

        case 'negate': {
          if (isCommitted) {
            if (liveEval.ok && liveEval.value !== null) {
              const negated = cleanFloat(-liveEval.value);
              setExpression(String(negated));
              setCommittedDisplayExpr('');
              setIsCommitted(false);
            }
            return;
          }

          setExpression((prev) => {
            if (!prev) return prev;
            const span = getTrailingNumberSpan(prev);
            if (!span) return prev;
            if (span.number.startsWith('-')) {
              return `${span.prefix}${span.number.slice(1)}`;
            }
            if (span.number === '0' || span.number === '0%') {
              return prev;
            }
            return `${span.prefix}-${span.number}`;
          });
          break;
        }

        case 'backspace': {
          if (isCommitted) {
            setCommittedDisplayExpr('');
            setIsCommitted(false);
            setExpression((prev) => {
              if (prev.length <= 1 || (prev.startsWith('-') && prev.length === 2)) {
                return '';
              }
              return prev.slice(0, -1);
            });
            return;
          }

          setExpression((prev) => {
            if (!prev) return '';
            const next = prev.slice(0, -1);
            // Clean up orphaned unary minus after an operator (e.g. "12+-5" -> "12+-")
            if (next.endsWith('-') && next.length >= 2 && isOperator(next[next.length - 2])) {
              return next.slice(0, -1);
            }
            if (next === '-') return '';
            return next;
          });
          break;
        }

        case 'equals': {
          if (!expression) return;

          // Trim trailing dangling operator if user hits = right after an operator
          const cleanExpr = isOperator(expression[expression.length - 1])
            ? expression.slice(0, -1)
            : expression;

          if (!cleanExpr) {
            setExpression('');
            return;
          }

          const result = evaluateExpression(cleanExpr, {
            allowTrailingOperator: false,
          });

          if (!result.ok || result.value === null) {
            // Keep expression visible so user sees error message
            return;
          }

          const formattedExpr = formatExpressionForDisplay(cleanExpr);
          if (hasOperation(cleanExpr)) {
            const entry: HistoryEntry = {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              expression: cleanExpr,
              formattedExpression: formattedExpr,
              result: result.formatted,
              rawResult: result.value,
              timestamp: Date.now(),
            };
            setHistory((prev) => [entry, ...prev].slice(0, 50));
          }

          setCommittedDisplayExpr(formattedExpr);
          setExpression(String(cleanFloat(result.value)));
          setIsCommitted(true);
          break;
        }
      }
    },
    [expression, isCommitted, liveEval]
  );

  // Full physical keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }

      const key = e.key;

      if (key >= '0' && key <= '9') {
        e.preventDefault();
        triggerKeyFeedback(`digit-${key}`);
        handleAction({ type: 'digit', value: key });
        return;
      }

      if (key === '.' || key === ',') {
        e.preventDefault();
        triggerKeyFeedback('decimal');
        handleAction({ type: 'decimal' });
        return;
      }

      if (key === '+' || key === '-' || key === '*' || key === '/') {
        e.preventDefault();
        triggerKeyFeedback(`op-${key}`);
        handleAction({ type: 'operator', op: key });
        return;
      }

      if (key === 'x' || key === 'X') {
        e.preventDefault();
        triggerKeyFeedback('op-*');
        handleAction({ type: 'operator', op: '*' });
        return;
      }

      if (key === '%') {
        e.preventDefault();
        triggerKeyFeedback('percent');
        handleAction({ type: 'percent' });
        return;
      }

      if (key === 'Enter' || key === '=') {
        e.preventDefault();
        triggerKeyFeedback('equals');
        handleAction({ type: 'equals' });
        return;
      }

      if (key === 'Backspace') {
        e.preventDefault();
        triggerKeyFeedback('backspace');
        handleAction({ type: 'backspace' });
        return;
      }

      if (key === 'Escape' || key === 'Delete' || key === 'c' || key === 'C') {
        e.preventDefault();
        triggerKeyFeedback('clear');
        handleAction({ type: 'clear' });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAction, triggerKeyFeedback]);

  const handleRecallExpression = useCallback((entry: HistoryEntry) => {
    setExpression(entry.expression);
    setCommittedDisplayExpr('');
    setIsCommitted(false);
  }, []);

  const handleRecallResult = useCallback(
    (entry: HistoryEntry) => {
      const valueStr = String(cleanFloat(entry.rawResult));
      if (!expression || isCommitted) {
        setExpression(valueStr);
        setCommittedDisplayExpr('');
        setIsCommitted(false);
      } else if (isOperator(expression[expression.length - 1])) {
        setExpression((prev) => `${prev}${valueStr}`);
      } else {
        setExpression(valueStr);
      }
    },
    [expression, isCommitted]
  );

  const handleClearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  const expressionDisplay = isCommitted
    ? committedDisplayExpr
    : formatExpressionForDisplay(expression);

  const showLivePreview =
    !isCommitted && hasOperation(expression) && liveEval.ok;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F4F0] dark:bg-[#0D0E11] text-zinc-900 dark:text-zinc-100">
      {/* Clean Single-Row Top Bar */}
      <header className="w-full border-b border-[#E2E2DA] dark:border-[#1E212A]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <span className="text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-50 whitespace-nowrap shrink-0">
            Calculex
          </span>

          {/* Theme Switch Segmented Control */}
          <div
            className="inline-flex items-center p-1 rounded-lg bg-[#E6E6DE] dark:bg-[#171920] border border-[#D6D6CE] dark:border-[#262934] shrink-0"
            role="group"
            aria-label="Color theme"
          >
            <button
              type="button"
              onClick={() => setTheme('light')}
              aria-pressed={theme === 'light'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                theme === 'light'
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Light</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              aria-pressed={theme === 'dark'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                theme === 'dark'
                  ? 'bg-[#262A36] text-white shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <Moon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Dark</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Responsive Workspace */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-[minmax(340px,430px)_1fr] gap-6 lg:gap-8 items-stretch">
          {/* Primary Anchor: Tactile Calculator Chassis */}
          <section
            aria-label="Calculator"
            className="rounded-3xl bg-[#EFEFE9] dark:bg-[#171920] border border-[#D8D8CF] dark:border-[#262934] p-5 sm:p-6 shadow-[0_14px_40px_-16px_rgba(24,24,27,0.12)] dark:shadow-[0_18px_48px_-16px_rgba(0,0,0,0.6)] flex flex-col gap-5"
          >
            <CalculatorDisplay
              expressionDisplay={expressionDisplay}
              resultDisplay={liveEval.formatted}
              isLivePreview={showLivePreview}
              isCommitted={isCommitted}
              error={liveEval.error}
            />

            <CalculatorKeypad
              onKeyAction={handleAction}
              activeOperator={activeOperator}
              pressedKeyId={pressedKeyId}
            />
          </section>

          {/* Companion Panel: Calculation Tape & Keyboard Controls */}
          <CalculationTape
            history={history}
            onRecallExpression={handleRecallExpression}
            onRecallResult={handleRecallResult}
            onClearHistory={handleClearHistory}
          />
        </div>
      </main>
    </div>
  );
}
