'use client';

import { t } from '@tripflix/i18n';
import { cn } from '@tripflix/ui-web';
import Link from 'next/link';
import { useState } from 'react';
import { ChevronDownIcon, adminIcons } from './icons';
import type { AdminNavGroup, AdminNavItem } from './nav-types';

const STORAGE_KEY = 'tripflix-admin-nav-collapsed';
const groupAccent: Record<AdminNavGroup['id'], string> = {
  overview: 'bg-teal',
  content: 'bg-coral',
  commerce: 'bg-sun',
  people: 'bg-teal',
  system: 'bg-text-subtle',
};

function readCollapsed(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

function writeCollapsed(value: Record<string, boolean>) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Trình duyệt chặn lưu trữ: menu vẫn dùng được, chỉ không nhớ trạng thái thu gọn.
  }
}

const isActive = (item: AdminNavItem, pathname: string) =>
  item.href === '/' ? pathname === '/' : pathname === item.href || pathname.startsWith(`${item.href}/`);

function NavLink({
  item,
  pathname,
  count,
  isCompact,
  onNavigate,
}: {
  item: AdminNavItem;
  pathname: string;
  count?: number;
  isCompact: boolean;
  onNavigate?: () => void;
}) {
  const Icon = adminIcons[item.icon];
  const active = isActive(item, pathname);
  return (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      title={isCompact ? t(item.label) : undefined}
      onClick={onNavigate}
      className={cn(
        'relative flex min-h-9 items-center gap-2.5 rounded-adm px-3 py-1 text-[13px]',
        'transition-colors duration-150 ease-adm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sun motion-reduce:transition-none',
        active
          ? 'bg-teal-ink font-semibold text-white before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-r-full before:bg-coral-soft'
          : 'text-white/80 hover:bg-white/10 hover:text-white',
        isCompact && 'lg:justify-center lg:px-0',
      )}
    >
      <span className={cn('shrink-0', active ? 'text-white' : 'text-white/65')}>
        <Icon />
      </span>
      <span className={cn('min-w-0 flex-1 truncate', isCompact && 'lg:sr-only')}>{t(item.label)}</span>
      {count !== undefined && (
        <span
          className={cn(
            'min-w-5 rounded-full px-1.5 text-center text-[11px] leading-5 tabular-nums',
            active ? 'bg-white/20 text-white' : 'bg-white/10 text-white/85',
            isCompact &&
              (count > 0
                ? 'lg:absolute lg:top-0.5 lg:right-0.5 lg:min-w-3.5 lg:bg-coral-tint lg:px-0.5 lg:text-[9px] lg:leading-3.5 lg:text-coral-ink'
                : 'lg:hidden'),
          )}
        >
          {count}
        </span>
      )}
    </Link>
  );
}

/**
 * Menu bên trái: nhóm theo nghiệp vụ, thu gọn được (nhớ trong localStorage).
 * Nhóm chứa trang đang mở luôn mở để không mất vị trí.
 */
export function SidebarNav({
  groups,
  pathname,
  counts = {},
  label,
  isCompact = false,
  onNavigate,
}: {
  groups: readonly AdminNavGroup[];
  pathname: string;
  counts?: Partial<Record<string, number>>;
  label: string;
  isCompact?: boolean;
  onNavigate?: () => void;
}) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(readCollapsed);
  const toggle = (id: string) =>
    setCollapsed((current) => {
      const next = { ...current, [id]: !current[id] };
      writeCollapsed(next);
      return next;
    });

  return (
    <nav
      aria-label={label}
      className={cn(
        'min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3 [scrollbar-color:var(--color-text-subtle)_transparent] [scrollbar-width:thin]',
        isCompact && 'lg:space-y-2 lg:px-2',
      )}
    >
      {groups.map((group) => {
        const hasActive = group.items.some((item) => isActive(item, pathname));
        const isOpen = !group.label || hasActive || !collapsed[group.id];
        const listId = `admin-nav-${group.id}`;
        return (
          <div
            key={group.id}
            className={cn(isCompact && group.label && 'lg:border-t lg:border-white/15 lg:pt-2')}
          >
            {group.label && (
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={listId}
                onClick={() => toggle(group.id)}
                disabled={hasActive}
                className={cn(
                  'mb-1 flex min-h-7 w-full items-center justify-between rounded-adm-sm px-3 text-left text-[11px] font-semibold uppercase tracking-wide',
                  'transition-colors duration-150 ease-adm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sun motion-reduce:transition-none',
                  hasActive ? 'text-white' : 'text-white/65 hover:bg-white/10 hover:text-white',
                  'disabled:cursor-default',
                  isCompact && 'lg:hidden',
                )}
              >
                <span className="flex items-center gap-2">
                  <span
                    className={cn('h-1.5 w-1.5 rounded-full', groupAccent[group.id])}
                    aria-hidden="true"
                  />
                  {group.label}
                </span>
                <span
                  className={cn(
                    'transition-transform duration-150 ease-adm motion-reduce:transition-none',
                    !isOpen && '-rotate-90',
                  )}
                >
                  <ChevronDownIcon width={14} height={14} />
                </span>
              </button>
            )}
            <ul
              id={listId}
              className={cn('space-y-0.5', !isOpen && (isCompact ? 'hidden lg:block' : 'hidden'))}
            >
              {group.items.map((item) => (
                <li key={item.href}>
                  <NavLink
                    item={item}
                    pathname={pathname}
                    count={counts[item.href]}
                    isCompact={isCompact}
                    onNavigate={onNavigate}
                  />
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
