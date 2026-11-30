'use client';

import { cn } from '@tripflix/ui-web';
import type { KeyboardEvent, ReactNode } from 'react';

export interface TabItem<Id extends string> {
  id: Id;
  label: string;
  /** Số đếm nhỏ cạnh nhãn (ví dụ số hồ sơ chờ). */
  count?: number;
}

const tabId = (prefix: string, id: string) => `${prefix}-tab-${id}`;
const panelId = (prefix: string, id: string) => `${prefix}-panel-${id}`;

/**
 * Tab theo mẫu ARIA tablist: mũi tên trái/phải đổi tab, Home/End nhảy đầu/cuối,
 * chỉ tab đang chọn nằm trong thứ tự Tab của bàn phím.
 */
export function Tabs<Id extends string>({
  label,
  idPrefix,
  tabs,
  active,
  onChange,
}: {
  label: string;
  idPrefix: string;
  tabs: readonly TabItem<Id>[];
  active: Id;
  onChange: (id: Id) => void;
}) {
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const target =
      event.key === 'ArrowRight'
        ? (index + 1) % tabs.length
        : event.key === 'ArrowLeft'
          ? (index - 1 + tabs.length) % tabs.length
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? tabs.length - 1
              : -1;
    const next = tabs[target];
    if (!next) return;
    event.preventDefault();
    onChange(next.id);
    document.getElementById(tabId(idPrefix, next.id))?.focus();
  };
  return (
    <div
      role="tablist"
      aria-label={label}
      className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-adm-lg border border-border bg-surface-muted p-1"
    >
      {tabs.map((tab, index) => {
        const isSelected = tab.id === active;
        return (
          <button
            key={tab.id}
            id={tabId(idPrefix, tab.id)}
            type="button"
            role="tab"
            aria-selected={isSelected}
            aria-controls={panelId(idPrefix, tab.id)}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              'flex h-9 shrink-0 items-center gap-2 rounded-adm px-3 text-[13px] font-medium whitespace-nowrap',
              'transition-colors duration-150 ease-adm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-coral motion-reduce:transition-none',
              isSelected ? 'bg-teal-ink text-white' : 'text-ink hover:bg-background',
            )}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[11px] leading-none tabular-nums',
                  isSelected ? 'bg-white/20 text-white' : 'bg-background text-ink',
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Vùng nội dung của tab đang chọn; gắn đúng aria-labelledby với `Tabs` cùng `idPrefix`. */
export function TabPanel({
  idPrefix,
  active,
  children,
}: {
  idPrefix: string;
  active: string;
  children: ReactNode;
}) {
  return (
    <div role="tabpanel" id={panelId(idPrefix, active)} aria-labelledby={tabId(idPrefix, active)}>
      {children}
    </div>
  );
}
