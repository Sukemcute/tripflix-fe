'use client';

import { cn } from '@tripflix/ui-web';

const tones = {
  neutral: {
    active: 'border-teal-ink bg-teal-ink text-white',
    idle: 'border-transparent bg-background text-ink hover:bg-sea-mist',
  },
  warning: { active: 'border-ink bg-sun text-ink', idle: 'border-sun bg-sun-soft text-ink hover:border-ink' },
  danger: {
    active: 'border-coral-ink bg-coral-ink text-white',
    idle: 'border-coral bg-coral-tint text-coral-ink hover:border-coral-ink',
  },
  info: {
    active: 'border-navy bg-navy text-white',
    idle: 'border-text-subtle bg-surface-muted text-navy hover:border-navy',
  },
  success: {
    active: 'border-teal-ink bg-teal-ink text-white',
    idle: 'border-teal bg-sea-mist text-teal-ink hover:border-teal-ink',
  },
} as const;

export interface SegmentedOption<Id extends string> {
  id: Id;
  label: string;
  count?: number;
  tone?: keyof typeof tones;
}

/** Nhóm nút chọn một trong vài trạng thái (ví dụ Chờ duyệt / Đã duyệt / Đã ẩn). Dùng aria-pressed trên từng nút. */
export function Segmented<Id extends string>({
  label,
  options,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  options: readonly SegmentedOption<Id>[];
  value: Id;
  onChange: (id: Id) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset className="m-0 inline-flex max-w-full min-w-0 flex-wrap gap-1.5 rounded-adm border border-border bg-surface p-1">
      <legend className="sr-only">{label}</legend>
      {options.map((option) => {
        const isActive = option.id === value;
        const tone = tones[option.tone ?? 'neutral'];
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={isActive}
            disabled={disabled}
            onClick={() => onChange(option.id)}
            className={cn(
              'inline-flex min-h-7 items-center gap-1.5 rounded-adm-sm border px-2.5 text-[13px] font-medium whitespace-nowrap',
              'transition-colors duration-150 ease-adm motion-reduce:transition-none disabled:opacity-50',
              'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-ink',
              isActive ? tone.active : tone.idle,
            )}
          >
            {option.label}
            {option.count !== undefined && (
              <span
                className={cn(
                  'min-w-4 rounded-full px-1 text-center text-[11px] leading-4 tabular-nums',
                  isActive ? 'bg-white/20 text-inherit' : 'bg-background/80 text-inherit',
                )}
              >
                {option.count}
              </span>
            )}
          </button>
        );
      })}
    </fieldset>
  );
}
