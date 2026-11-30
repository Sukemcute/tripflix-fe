'use client';
import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { moderationApi, useApiSession } from '@tripflix/api-client';
import { adminControllerGetMe } from '@tripflix/api-client/core-api/admin/admin';
import { adminModuleAccessControllerGetEffective } from '@tripflix/api-client/core-api/admin-module-access/admin-module-access';
import { useMutation, useQuery, useQueryClient, useIsFetching } from '@tanstack/react-query';
import { vi } from '@tripflix/i18n';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AdminButton } from '@/ui/button';
import { ChevronDownIcon, CloseIcon, LogoutIcon, MenuIcon, RefreshIcon } from '@/ui/icons';
import { SidebarNav } from '@/ui/sidebar-nav';
import { AdminApiError } from './api-state';
import { getVisibleNavGroups } from './nav';
import { AdminModulesContext } from './module-access';
import { LoadingState } from './operations-ui';
import { useAdminRealtime } from './use-admin-realtime';

const copy = vi.adminOperations;

const realtimeLabels = {
  live: { full: copy.live, dot: 'bg-teal' },
  offline: { full: copy.offline, dot: 'bg-danger' },
  connecting: { full: copy.reconnecting, dot: 'bg-sun' },
} as const;

const SIDEBAR_STORAGE_KEY = 'tripflix-admin-sidebar-compact';

function readCompactSidebar(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

const sidebarActionClass = 'text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-sun';

function Logo({ onNavigate }: { onNavigate: () => void }) {
  return (
    <Link
      href="/"
      onClick={onNavigate}
      className="inline-flex min-w-0 items-center gap-2 rounded-adm bg-background px-2.5 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sun"
      aria-label={vi.admin.title}
    >
      <Image src="/brand/tripflix-logo.svg" alt="" width={88} height={26} priority className="h-6 w-auto" />
      <span className="rounded-adm-sm bg-coral-tint px-1.5 py-0.5 text-[11px] font-semibold text-coral-ink">
        Admin
      </span>
    </Link>
  );
}

/**
 * Khung chung của Admin: đăng nhập, quyền, menu, realtime. Nằm trong layout của route group `(console)`
 * nên không bị dựng lại khi chuyển trang. Từng trang tự kiểm quyền và vẽ tiêu đề qua `AdminPage`.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const { user, isReady, error, session } = useApiSession();
  const router = useRouter();
  const pathname = usePathname();
  const client = useQueryClient();
  const fetching = useIsFetching();
  // Menu mobile mở theo trang đang xem: chuyển trang thì tự đóng, không cần effect.
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const [isCompact, setIsCompact] = useState(readCompactSidebar);
  function toggleSidebar() {
    const next = !isCompact;
    setIsCompact(next);
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
    } catch {
      // Sidebar vẫn thu gọn được nếu trình duyệt chặn lưu trữ.
    }
  }
  const menuOpen = menuPath === pathname;
  const setMenuOpen = (open: boolean) => setMenuPath(open ? pathname : null);
  const isStaff = user?.role === 'moderator' || user?.role === 'superadmin';
  const access = useQuery({
    queryKey: ['admin', 'module-access', 'effective', user?.id],
    enabled: isReady && user?.role === 'moderator',
    queryFn: async ({ signal }) => (await adminModuleAccessControllerGetEffective({ signal })).data.modules,
    refetchInterval: 30_000,
  });
  const groups = getVisibleNavGroups(user?.role, access.data);
  const modules = groups.flatMap((group) => group.items.map((item) => item.href));
  const hasModeration = modules.includes('/moderation');
  const status = useAdminRealtime(isReady && (hasModeration || modules.includes('/audit')));
  const profile = useQuery({
    queryKey: ['admin', 'me', user?.id],
    enabled: isReady && isStaff,
    queryFn: async ({ signal }) => (await adminControllerGetMe({ signal })).data,
  });
  const stats = useQuery({
    queryKey: ['moderation', 'stats'],
    enabled: isReady && hasModeration,
    queryFn: ({ signal }) => moderationApi.stats(signal),
    refetchInterval: 30_000,
  });
  const logout = useMutation({
    mutationFn: () => session.logout(),
    onSuccess: () => router.replace('/login'),
  });
  useEffect(() => {
    if (isReady && !user && !error) router.replace(`/login?returnTo=${encodeURIComponent(pathname)}`);
  }, [isReady, user, error, pathname, router]);
  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuPath(null);
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [menuOpen]);

  if (!isReady)
    return (
      <main className="mx-auto max-w-4xl p-8">
        <LoadingState />
      </main>
    );
  if (!user)
    return (
      <main className="mx-auto max-w-md space-y-5 p-8">
        <AdminApiError
          error={error}
          retry={() => {
            void session.initialize();
          }}
        />
        <Link href={`/login?returnTo=${encodeURIComponent(pathname)}`}>{vi.api.loginRequired}</Link>
      </main>
    );
  if (!isStaff)
    return (
      <main className="mx-auto max-w-md space-y-5 p-8">
        <p role="alert">{vi.api.staffOnly}</p>
        <AdminApiError error={logout.error} />
        <AdminButton disabled={logout.isPending} onClick={() => logout.mutate()}>
          {vi.api.logout}
        </AdminButton>
      </main>
    );

  const name = profile.data?.displayName ?? user.displayName;
  const initials = name
    ?.trim()
    .split(/\s+/)
    .map((word) => word[0])
    .slice(-2)
    .join('')
    .toUpperCase();
  const realtime = realtimeLabels[status];
  const roleLabel = user.role === 'superadmin' ? copy.superadmin : copy.moderator;
  const sidebarToggleLabel = isCompact ? copy.expandSidebar : copy.collapseSidebar;

  return (
    <div className="min-h-dvh bg-background text-ink">
      <a
        href="#admin-content"
        className="sr-only z-50 rounded-adm bg-teal-ink p-3 text-background focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        {copy.skip}
      </a>
      {menuOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-overlay lg:hidden"
          aria-label={copy.closeMenu}
          onClick={() => setMenuOpen(false)}
        />
      )}
      <aside
        id="admin-navigation"
        className={`fixed inset-y-0 left-0 z-40 w-60 max-w-[calc(100vw-2.5rem)] flex-col border-r border-white/15 bg-navy text-white lg:flex ${menuOpen ? 'flex' : 'hidden'} ${isCompact ? 'lg:w-16' : ''}`}
      >
        <div
          className={`flex min-h-16 shrink-0 items-center justify-between gap-2 border-b border-white/15 px-4 py-2 ${isCompact ? 'lg:justify-center lg:px-2' : ''}`}
        >
          <div className={isCompact ? 'lg:hidden' : undefined}>
            <Logo onNavigate={() => setMenuOpen(false)} />
          </div>
          <AdminButton
            className={`hidden lg:inline-flex ${sidebarActionClass}`}
            variant="ghost"
            size="icon"
            title={sidebarToggleLabel}
            aria-label={sidebarToggleLabel}
            aria-expanded={!isCompact}
            aria-controls="admin-navigation"
            onClick={toggleSidebar}
          >
            <ChevronDownIcon className={isCompact ? '-rotate-90' : 'rotate-90'} />
          </AdminButton>
          <AdminButton
            className={`lg:hidden ${sidebarActionClass}`}
            variant="ghost"
            size="icon"
            aria-label={copy.closeMenu}
            onClick={() => setMenuOpen(false)}
          >
            <CloseIcon />
          </AdminButton>
        </div>
        <SidebarNav
          label={copy.navigation}
          groups={groups}
          pathname={pathname}
          counts={{ '/moderation': stats.data?.pendingTotal }}
          isCompact={isCompact}
          onNavigate={() => setMenuOpen(false)}
        />
        <div
          className={`flex shrink-0 items-center gap-2 border-t border-white/15 bg-white/5 px-3 py-2 ${isCompact ? 'lg:flex-col lg:px-1' : ''}`}
        >
          <div className="relative shrink-0" title={`${name} · ${roleLabel}`}>
            <span
              className="flex h-7 w-7 items-center justify-center rounded-adm bg-sea-mist text-[11px] font-semibold text-teal-ink"
              aria-hidden="true"
            >
              {initials}
            </span>
            {(hasModeration || modules.includes('/audit')) && (
              <output
                title={realtime.full}
                className={`absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-navy ${realtime.dot}`}
              >
                <span className="sr-only">{realtime.full}</span>
              </output>
            )}
          </div>
          <div className={`min-w-0 flex-1 ${isCompact ? 'lg:sr-only' : ''}`} title={`${name} · ${roleLabel}`}>
            <p className="truncate text-xs font-medium">{name}</p>
            <p className="sr-only">{roleLabel}</p>
          </div>
          <div className={`flex shrink-0 items-center gap-0.5 ${isCompact ? 'lg:gap-0' : ''}`}>
            <AdminButton
              variant="ghost"
              size="icon"
              className={`h-7 w-7 ${sidebarActionClass}`}
              title={copy.refresh}
              aria-label={copy.refresh}
              onClick={() => void client.invalidateQueries({ refetchType: 'active' })}
            >
              <RefreshIcon className={fetching ? 'motion-safe:animate-spin' : ''} />
            </AdminButton>
            <AdminButton
              variant="ghost"
              size="icon"
              className={`h-7 w-7 ${sidebarActionClass}`}
              title={vi.api.logout}
              aria-label={vi.api.logout}
              disabled={logout.isPending}
              onClick={() => logout.mutate()}
            >
              <LogoutIcon />
            </AdminButton>
          </div>
        </div>
      </aside>
      <div className={`min-w-0 ${isCompact ? 'lg:pl-16' : 'lg:pl-60'}`}>
        <header className="sticky top-0 z-30 flex h-12 items-center gap-3 border-b border-border bg-background px-3 lg:hidden">
          <AdminButton
            variant="ghost"
            size="icon"
            aria-label={copy.menu}
            aria-expanded={menuOpen}
            aria-controls="admin-navigation"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </AdminButton>
          <Image
            src="/brand/tripflix-logo.svg"
            alt={vi.admin.title}
            width={67}
            height={20}
            className="h-5 w-auto"
          />
        </header>
        <main id="admin-content" className="focus:outline-none" tabIndex={-1}>
          <AdminApiError error={logout.error} />
          <AdminApiError error={profile.error} retry={() => void profile.refetch()} />
          <AdminApiError error={access.error} retry={() => void access.refetch()} />
          {profile.isPending || (user.role === 'moderator' && access.isPending) ? (
            <LoadingState />
          ) : profile.data && (user.role === 'superadmin' || access.data) ? (
            // Trang dùng useSearchParams (trạng thái trên URL) cần ranh giới Suspense.
            <AdminModulesContext.Provider value={modules}>
              <Suspense fallback={<LoadingState />}>{children}</Suspense>
            </AdminModulesContext.Provider>
          ) : null}
        </main>
      </div>
    </div>
  );
}
