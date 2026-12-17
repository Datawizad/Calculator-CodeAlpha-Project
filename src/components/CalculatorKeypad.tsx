import { Delete } from 'lucide-react';
import { Operator } from '../utils/calculatorEngine';

export type KeyVariant = 'digit' | 'utility' | 'operator' | 'equals';

export interface KeypadButtonConfig {
  id: string;
  label: string;
  ariaLabel: string;
  variant: KeyVariant;
  action:
    | { type: 'digit'; value: string }
    | { type: 'decimal' }
    | { type: 'operator'; op: Operator }
    | { type: 'percent' }
    | { type: 'negate' }
    | { type: 'clear' }
    | { type: 'backspace' }
    | { type: 'equals' };
}

export const KEYPAD_BUTTONS: KeypadButtonConfig[] = [
  {
    id: 'clear',
    label: 'AC',
    ariaLabel: 'All Clear',
    variant: 'utility',
    action: { type: 'clear' },
  },
  {
    id: 'backspace',
    label: '⌫',
    ariaLabel: 'Backspace',
    variant: 'utility',
    action: { type: 'backspace' },
  },
  {
    id: 'percent',
    label: '%',
    ariaLabel: 'Percent',
    variant: 'utility',
    action: { type: 'percent' },
  },
  {
    id: 'op-/',
    label: '÷',
    ariaLabel: 'Divide',
    variant: 'operator',
    action: { type: 'operator', op: '/' },
  },
  {
    id: 'digit-7',
    label: '7',
    ariaLabel: '7',
    variant: 'digit',
    action: { type: 'digit', value: '7' },
  },
  {
    id: 'digit-8',
    label: '8',
    ariaLabel: '8',
    variant: 'digit',
    action: { type: 'digit', value: '8' },
  },
  {
    id: 'digit-9',
    label: '9',
    ariaLabel: '9',
    variant: 'digit',
    action: { type: 'digit', value: '9' },
  },
  {
    id: 'op-*',
    label: '×',
    ariaLabel: 'Multiply',
    variant: 'operator',
    action: { type: 'operator', op: '*' },
  },
  {
    id: 'digit-4',
    label: '4',
    ariaLabel: '4',
    variant: 'digit',
    action: { type: 'digit', value: '4' },
  },
  {
    id: 'digit-5',
    label: '5',
    ariaLabel: '5',
    variant: 'digit',
    action: { type: 'digit', value: '5' },
  },
  {
    id: 'digit-6',
    label: '6',
    ariaLabel: '6',
    variant: 'digit',
    action: { type: 'digit', value: '6' },
  },
  {
    id: 'op--',
    label: '−',
    ariaLabel: 'Subtract',
    variant: 'operator',
    action: { type: 'operator', op: '-' },
  },
  {
    id: 'digit-1',
    label: '1',
    ariaLabel: '1',
    variant: 'digit',
    action: { type: 'digit', value: '1' },
  },
  {
    id: 'digit-2',
    label: '2',
    ariaLabel: '2',
    variant: 'digit',
    action: { type: 'digit', value: '2' },
  },
  {
    id: 'digit-3',
    label: '3',
    ariaLabel: '3',
    variant: 'digit',
    action: { type: 'digit', value: '3' },
  },
  {
    id: 'op-+',
    label: '+',
    ariaLabel: 'Add',
    variant: 'operator',
    action: { type: 'operator', op: '+' },
  },
  {
    id: 'negate',
    label: '±',
    ariaLabel: 'Toggle positive or negative sign',
    variant: 'digit',
    action: { type: 'negate' },
  },
  {
    id: 'digit-0',
    label: '0',
    ariaLabel: '0',
    variant: 'digit',
    action: { type: 'digit', value: '0' },
  },
  {
    id: 'decimal',
    label: '.',
    ariaLabel: 'Decimal point',
    variant: 'digit',
    action: { type: 'decimal' },
  },
  {
    id: 'equals',
    label: '=',
    ariaLabel: 'Equals',
    variant: 'equals',
    action: { type: 'equals' },
  },
];

interface CalculatorKeypadProps {
  onKeyAction: (action: KeypadButtonConfig['action']) => void;
  activeOperator: Operator | null;
  pressedKeyId: string | null;
}

export function CalculatorKeypad({
  onKeyAction,
  activeOperator,
  pressedKeyId,
}: CalculatorKeypadProps) {
  const getVariantClasses = (btn: KeypadButtonConfig, isActiveOp: boolean, isPressed: boolean) => {
    const pressTransform = isPressed
      ? 'scale-[0.95] translate-y-[1px]'
      : 'active:scale-[0.95] active:translate-y-[1px]';

    switch (btn.variant) {
      case 'digit':
        return `${pressTransform} bg-white dark:bg-[#21242D] text-zinc-900 dark:text-zinc-100 border border-[#DCDCD3] dark:border-[#2E323E] hover:bg-[#FAF9F6] dark:hover:bg-[#282C37] shadow-[0_2px_0_0_rgba(0,0,0,0.06)] dark:shadow-[0_2px_0_0_rgba(0,0,0,0.35)] ${
          isPressed ? 'bg-[#F0EFEA] dark:bg-[#2C313D]' : ''
        }`;

      case 'utility':
        return `${pressTransform} bg-[#E4E4DC] dark:bg-[#191B22] text-zinc-800 dark:text-zinc-200 border border-[#D2D2C8] dark:border-[#282B36] hover:bg-[#DADAD0] dark:hover:bg-[#21242D] shadow-[0_2px_0_0_rgba(0,0,0,0.05)] dark:shadow-[0_2px_0_0_rgba(0,0,0,0.3)] ${
          btn.id === 'clear' ? 'text-orange-700 dark:text-orange-400 font-semibold' : ''
        } ${isPressed ? 'bg-[#D2D2C7] dark:bg-[#252833]' : ''}`;

      case 'operator':
        return `${pressTransform} border shadow-[0_2px_0_0_rgba(0,0,0,0.12)] dark:shadow-[0_2px_0_0_rgba(0,0,0,0.45)] ${
          isActiveOp
            ? 'bg-orange-600 dark:bg-orange-500 text-white border-orange-700 dark:border-orange-400 ring-2 ring-orange-500/30'
            : 'bg-[#27272A] dark:bg-[#2B2F3B] text-white border-[#18181B] dark:border-[#383D4C] hover:bg-[#3F3F46] dark:hover:bg-[#343948]'
        } ${isPressed && !isActiveOp ? 'bg-[#3F3F46] dark:bg-[#3A4050]' : ''}`;

      case 'equals':
        return `${pressTransform} bg-[#EA580C] dark:bg-[#F97316] text-white border border-[#C2410C] dark:border-[#EA580C] hover:bg-[#DC4E07] dark:hover:bg-[#EA660C] shadow-[0_2px_0_0_rgba(154,52,18,0.35)] ${
          isPressed ? 'bg-[#C2410C] dark:bg-[#DC5A06]' : ''
        }`;
    }
  };

  return (
    <div
      className="grid grid-cols-4 gap-3 sm:gap-3.5"
      role="group"
      aria-label="Calculator keypad"
    >
      {KEYPAD_BUTTONS.map((btn) => {
        const isActiveOp =
          btn.action.type === 'operator' && activeOperator === btn.action.op;
        const isPressed = pressedKeyId === btn.id;

        return (
          <button
            key={btn.id}
            type="button"
            onClick={() => onKeyAction(btn.action)}
            aria-label={btn.ariaLabel}
            aria-pressed={isActiveOp ? true : undefined}
            className={`min-h-[64px] sm:min-h-[70px] rounded-xl flex items-center justify-center select-none cursor-pointer transition-all duration-100 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[#EFEFE9] dark:focus-visible:ring-offset-[#171920] ${
              btn.variant === 'operator' || btn.variant === 'equals'
                ? 'font-mono text-2xl font-medium'
                : btn.variant === 'utility'
                  ? 'font-sans text-lg font-medium'
                  : 'font-mono text-2xl font-medium'
            } ${getVariantClasses(btn, isActiveOp, isPressed)}`}
          >
            {btn.id === 'backspace' ? (
              <Delete className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
            ) : (
              <span>{btn.label}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
