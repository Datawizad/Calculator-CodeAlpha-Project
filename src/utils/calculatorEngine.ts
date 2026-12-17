export type Operator = '+' | '-' | '*' | '/';

export interface CalcEvaluation {
  ok: boolean;
  value: number | null;
  formatted: string;
  error?: string;
}

export interface HistoryEntry {
  id: string;
  expression: string;
  formattedExpression: string;
  result: string;
  rawResult: number;
  timestamp: number;
}

const DISPLAY_OPERATORS: Record<Operator, string> = {
  '+': '+',
  '-': '−',
  '*': '×',
  '/': '÷',
};

export function isOperator(char: string): char is Operator {
  return char === '+' || char === '-' || char === '*' || char === '/';
}

/**
 * Normalizes floating-point arithmetic artifacts (e.g. 0.1 + 0.2 -> 0.3)
 */
export function cleanFloat(num: number): number {
  if (!Number.isFinite(num)) return num;
  if (Math.abs(num) < 1e-14) return 0;
  return Number(num.toPrecision(12));
}

/**
 * Formats a numeric value for crisp display with thousand separators
 * and exponential fallback for extreme magnitudes.
 */
export function formatResultNumber(num: number): string {
  if (!Number.isFinite(num)) {
    return 'Error';
  }

  const cleaned = cleanFloat(num);
  if (cleaned === 0) return '0';

  const abs = Math.abs(cleaned);
  if (abs >= 1e12 || (abs > 0 && abs < 1e-8)) {
    return cleaned.toExponential(6).replace(/\.?0+e/, 'e');
  }

  const str = cleaned.toString();
  const [intPart, decPart] = str.split('.');
  const sign = intPart.startsWith('-') ? '−' : '';
  const unsignedInt = intPart.replace('-', '');
  const groupedInt = unsignedInt.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  return decPart !== undefined ? `${sign}${groupedInt}.${decPart}` : `${sign}${groupedInt}`;
}

/**
 * Formats a raw number token string (preserving trailing dots and typing zeros)
 * for the expression display line.
 */
function formatNumberTokenForDisplay(rawToken: string): string {
  const hasPercent = rawToken.endsWith('%');
  const core = hasPercent ? rawToken.slice(0, -1) : rawToken;

  if (core.includes('e') || core.includes('E')) {
    const signFixed = core.startsWith('-') ? `−${core.slice(1)}` : core;
    return hasPercent ? `${signFixed}%` : signFixed;
  }

  const isNegative = core.startsWith('-');
  const unsigned = isNegative ? core.slice(1) : core;
  const [intPart, decPart] = unsigned.split('.');

  const formattedInt =
    intPart === '' ? '' : intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  const signPrefix = isNegative ? '−' : '';
  const numberDisplay =
    decPart !== undefined
      ? `${signPrefix}${formattedInt}.${decPart}`
      : `${signPrefix}${formattedInt}`;

  return hasPercent ? `${numberDisplay}%` : numberDisplay;
}

type Token =
  | { type: 'number'; value: number; isPercent: boolean; raw: string }
  | { type: 'op'; op: Operator };

/**
 * Tokenizes an internal expression string such as "125+-25*0.5%"
 * Negative numbers are represented inline with '-' at the start of an expression
 * or immediately following another binary operator (via the ± button).
 */
function tokenizeExpression(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];

    if (ch === ' ') {
      i++;
      continue;
    }

    const prevToken = tokens[tokens.length - 1];
    const expectsUnary = !prevToken || prevToken.type === 'op';

    if (
      (ch >= '0' && ch <= '9') ||
      ch === '.' ||
      (ch === '-' && expectsUnary && i + 1 < expr.length && isDigitOrDot(expr[i + 1]))
    ) {
      let numStr = ch;
      i++;
      while (i < expr.length && isDigitOrDot(expr[i])) {
        numStr += expr[i];
        i++;
      }
      // Support scientific notation exponent part (e.g. 1.5e-9 or 2e+12)
      if (i < expr.length && (expr[i] === 'e' || expr[i] === 'E')) {
        numStr += expr[i];
        i++;
        if (i < expr.length && (expr[i] === '+' || expr[i] === '-')) {
          numStr += expr[i];
          i++;
        }
        while (i < expr.length && expr[i] >= '0' && expr[i] <= '9') {
          numStr += expr[i];
          i++;
        }
      }
      let isPercent = false;
      if (i < expr.length && expr[i] === '%') {
        isPercent = true;
        i++;
      }
      const parsed = Number(numStr);
      if (Number.isNaN(parsed)) {
        throw new Error('Invalid number');
      }
      tokens.push({
        type: 'number',
        value: parsed,
        isPercent,
        raw: isPercent ? `${numStr}%` : numStr,
      });
      continue;
    }

    if (isOperator(ch)) {
      tokens.push({ type: 'op', op: ch });
      i++;
      continue;
    }

    throw new Error(`Unexpected character: ${ch}`);
  }

  return tokens;
}

function isDigitOrDot(ch: string): boolean {
  return (ch >= '0' && ch <= '9') || ch === '.';
}

/**
 * Evaluates a tokenized arithmetic expression using standard operator precedence
 * and intuitive calculator percentage rules:
 * - Standalone N% -> N / 100
 * - A * N% or A / N% -> A * (N / 100) or A / (N / 100)
 * - A + N% or A - N% -> A + (A * N / 100) or A - (A * N / 100)
 */
function evaluateTokens(tokens: Token[]): number {
  if (tokens.length === 0) return 0;

  // Step 1: Parse multiplicative terms (* and /)
  interface TermNode {
    value: number;
    wasPercentTerm: boolean;
    percentRaw: number;
  }

  let idx = 0;

  function parseTerm(): TermNode {
    const first = tokens[idx];
    if (!first || first.type !== 'number') {
      throw new Error('Expected number');
    }
    idx++;

    let acc = first.isPercent ? first.value / 100 : first.value;
    let isSinglePercent = first.isPercent;
    const rawPct = first.value;

    while (idx < tokens.length) {
      const next = tokens[idx];
      if (next.type !== 'op' || (next.op !== '*' && next.op !== '/')) {
        break;
      }
      const op = next.op;
      idx++;
      const rhs = tokens[idx];
      if (!rhs || rhs.type !== 'number') {
        throw new Error('Expected operand');
      }
      idx++;

      const rhsVal = rhs.isPercent ? rhs.value / 100 : rhs.value;
      if (op === '*') {
        acc = cleanFloat(acc * rhsVal);
      } else {
        if (rhsVal === 0) {
          throw new Error('Cannot divide by 0');
        }
        acc = cleanFloat(acc / rhsVal);
      }
      isSinglePercent = false;
    }

    return {
      value: acc,
      wasPercentTerm: isSinglePercent,
      percentRaw: rawPct,
    };
  }

  const firstTerm = parseTerm();
  let total = firstTerm.value;

  while (idx < tokens.length) {
    const opToken = tokens[idx];
    if (opToken.type !== 'op' || (opToken.op !== '+' && opToken.op !== '-')) {
      throw new Error('Expected additive operator');
    }
    const op = opToken.op;
    idx++;

    const rhsTerm = parseTerm();
    const rhsVal = rhsTerm.wasPercentTerm
      ? cleanFloat(total * (rhsTerm.percentRaw / 100))
      : rhsTerm.value;

    total = op === '+' ? cleanFloat(total + rhsVal) : cleanFloat(total - rhsVal);
  }

  return total;
}

/**
 * Evaluates an expression safely in real-time.
 * If the expression ends with a dangling operator (e.g. "125+"),
 * evaluates the valid prefix for seamless live preview.
 */
export function evaluateExpression(
  rawExpr: string,
  options: { allowTrailingOperator?: boolean } = { allowTrailingOperator: true }
): CalcEvaluation {
  const trimmed = rawExpr.trim();
  if (!trimmed) {
    return { ok: true, value: 0, formatted: '0' };
  }

  let exprToParse = trimmed;
  if (options.allowTrailingOperator && isOperator(exprToParse[exprToParse.length - 1])) {
    exprToParse = exprToParse.slice(0, -1);
  }

  if (!exprToParse) {
    return { ok: true, value: 0, formatted: '0' };
  }

  try {
    const tokens = tokenizeExpression(exprToParse);
    if (tokens.length === 0) {
      return { ok: true, value: 0, formatted: '0' };
    }
    // Strip trailing op if any remained
    if (tokens[tokens.length - 1].type === 'op') {
      tokens.pop();
    }
    if (tokens.length === 0) {
      return { ok: true, value: 0, formatted: '0' };
    }

    const result = evaluateTokens(tokens);
    if (!Number.isFinite(result)) {
      return {
        ok: false,
        value: null,
        formatted: 'Error',
        error: 'Result out of range',
      };
    }

    return {
      ok: true,
      value: result,
      formatted: formatResultNumber(result),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid expression';
    return {
      ok: false,
      value: null,
      formatted: message === 'Cannot divide by 0' ? 'Cannot divide by 0' : 'Error',
      error: message,
    };
  }
}

/**
 * Converts an internal expression string (e.g. "1250*-2.5+10%")
 * into a human-friendly spaced display string (e.g. "1,250 × (−2.5) + 10%").
 */
export function formatExpressionForDisplay(rawExpr: string): string {
  if (!rawExpr) return '';

  const parts: string[] = [];
  let i = 0;

  while (i < rawExpr.length) {
    const ch = rawExpr[i];
    if (ch === ' ') {
      i++;
      continue;
    }

    const prevWasOpOrStart = parts.length === 0 || isOperatorChar(parts[parts.length - 1]);

    if (
      (ch >= '0' && ch <= '9') ||
      ch === '.' ||
      (ch === '-' && prevWasOpOrStart && i + 1 < rawExpr.length && isDigitOrDot(rawExpr[i + 1]))
    ) {
      let numToken = ch;
      i++;
      while (i < rawExpr.length && isDigitOrDot(rawExpr[i])) {
        numToken += rawExpr[i];
        i++;
      }
      if (i < rawExpr.length && (rawExpr[i] === 'e' || rawExpr[i] === 'E')) {
        numToken += rawExpr[i];
        i++;
        if (i < rawExpr.length && (rawExpr[i] === '+' || rawExpr[i] === '-')) {
          numToken += rawExpr[i];
          i++;
        }
        while (i < rawExpr.length && rawExpr[i] >= '0' && rawExpr[i] <= '9') {
          numToken += rawExpr[i];
          i++;
        }
      }
      if (i < rawExpr.length && rawExpr[i] === '%') {
        numToken += '%';
        i++;
      }
      const formattedNum = formatNumberTokenForDisplay(numToken);
      if (numToken.startsWith('-') && parts.length > 0) {
        parts.push(`(${formattedNum})`);
      } else {
        parts.push(formattedNum);
      }
      continue;
    }

    if (isOperator(ch)) {
      parts.push(DISPLAY_OPERATORS[ch]);
      i++;
      continue;
    }

    parts.push(ch);
    i++;
  }

  return parts.join(' ');
}

function isOperatorChar(token: string): boolean {
  return token === '+' || token === '−' || token === '×' || token === '÷';
}

/**
 * Extracts the active trailing number segment (if any) from the expression.
 */
export function getTrailingNumberSpan(expr: string): {
  prefix: string;
  number: string;
} | null {
  if (!expr) return null;
  if (isOperator(expr[expr.length - 1])) return null;

  let i = expr.length - 1;
  if (expr[i] === '%') {
    i--;
  }
  while (i >= 0 && isDigitOrDot(expr[i])) {
    i--;
  }
  // Check if '-' at index i is a unary minus
  if (i >= 0 && expr[i] === '-' && (i === 0 || isOperator(expr[i - 1]))) {
    i--;
  }

  const startIdx = i + 1;
  if (startIdx >= expr.length) return null;

  return {
    prefix: expr.slice(0, startIdx),
    number: expr.slice(startIdx),
  };
}

/**
 * Checks whether the expression contains at least one binary operator
 * or percentage sign (i.e., is a compound calculation rather than a single plain number).
 */
export function hasOperation(expr: string): boolean {
  if (!expr) return false;
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (ch === '%') return true;
    if (isOperator(ch)) {
      const isLeadingUnary = ch === '-' && (i === 0 || isOperator(expr[i - 1]));
      if (!isLeadingUnary) return true;
    }
  }
  return false;
}
