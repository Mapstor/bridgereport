import { ConditionCategory } from '@/types';

interface ConditionBadgeProps {
  condition: ConditionCategory | null;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

// Look D: a small square in the condition colour and the word, no pill.
const conditionConfig = {
  good: { text: 'text-ink', square: '#17212b', label: 'Good' },
  fair: { text: 'text-ink-2', square: '#8a96a3', label: 'Fair' },
  poor: { text: 'text-pencil', square: '#c62828', label: 'Poor' },
};

const sizeClasses = {
  sm: 'text-[13px]',
  md: 'text-[15px]',
  lg: 'text-[17px]',
};

export default function ConditionBadge({ condition, size = 'md', showLabel = true }: ConditionBadgeProps) {
  if (!condition) {
    return <span className={`inline-flex items-center gap-1.5 font-semibold text-ink-3 ${sizeClasses[size]}`}>{showLabel ? 'Unknown' : '—'}</span>;
  }
  const config = conditionConfig[condition];
  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold ${config.text} ${sizeClasses[size]}`}>
      <span aria-hidden="true" className="inline-block h-2 w-2" style={{ background: config.square }} />
      {showLabel ? config.label : condition.charAt(0).toUpperCase()}
    </span>
  );
}

/** Get the color class for a poorPct value */
export function getPoorPctColorClass(poorPct: number): string {
  if (poorPct < 5) return 'text-ink';
  if (poorPct <= 10) return 'text-ink-2';
  return 'text-pencil';
}

/** Get background color class for a poorPct value */
export function getPoorPctBgClass(poorPct: number): string {
  if (poorPct < 5) return 'bg-white';
  if (poorPct <= 10) return 'bg-[#f5f7f9]';
  return 'bg-[#fbeaea]';
}
