'use client';

import { useState } from 'react';
import {
  adminModuleAccessControllerGetConfig,
  adminModuleAccessControllerPutConfig,
} from '@tripflix/api-client/core-api/admin-module-access/admin-module-access';
import { AdminModule } from '@tripflix/api-client/core-api/model/index';
import { t, vi } from '@tripflix/i18n';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminButton } from '@/ui/button';
import { AdminDialog } from '@/ui/dialog';
import { AdminApiError } from '../shell/api-state';
import { adminNav } from '../shell/nav';
import { LoadingState } from '../shell/operations-ui';

const moduleOptions = Object.values(AdminModule);
const configKey = (scope: string) => ['admin', 'module-access', 'config', scope];

export function ModuleAccessDialog({
  scope,
  name,
  onClose,
}: {
  scope: string;
  name: string;
  onClose: () => void;
}) {
  const isRole = scope === 'moderator';
  const client = useQueryClient();
  const [draft, setDraft] = useState<AdminModule[]>();
  const loadConfig = async (target: string, signal: AbortSignal) =>
    (await adminModuleAccessControllerGetConfig(target, { signal })).data.modules;
  const config = useQuery({
    queryKey: configKey(scope),
    queryFn: ({ signal }) => loadConfig(scope, signal),
  });
  const inherited = useQuery({
    queryKey: configKey('moderator'),
    queryFn: ({ signal }) => loadConfig('moderator', signal),
    enabled: !isRole,
  });
  const save = useMutation({
    mutationFn: (modules: AdminModule[]) => adminModuleAccessControllerPutConfig(scope, { modules }),
    onSuccess: ({ data }) => {
      client.setQueryData(configKey(scope), data.modules);
      void client.invalidateQueries({ queryKey: ['admin', 'module-access', 'effective'] });
      onClose();
    },
  });
  const selected = draft ?? config.data ?? [];

  return (
    <AdminDialog
      title={isRole ? 'Module của vai trò Kiểm duyệt viên' : `Module bổ sung cho ${name}`}
      description={
        isRole
          ? 'Áp dụng cho tất cả tài khoản Kiểm duyệt viên.'
          : 'Tài khoản nhận các module của vai trò và các module bổ sung được chọn ở đây.'
      }
      onClose={onClose}
      isPending={save.isPending}
      footer={
        <>
          <AdminButton disabled={save.isPending} onClick={onClose}>
            {vi.adminOperations.done}
          </AdminButton>
          <AdminButton
            variant="primary"
            disabled={!draft || config.isError || save.isPending}
            onClick={() => save.mutate(selected)}
          >
            {save.isPending ? 'Đang lưu…' : 'Lưu thay đổi'}
          </AdminButton>
        </>
      }
    >
      <AdminApiError error={config.error} retry={() => void config.refetch()} />
      {!isRole && <AdminApiError error={inherited.error} retry={() => void inherited.refetch()} />}
      <AdminApiError error={save.error} />
      {config.isPending ? (
        <LoadingState />
      ) : (
        config.data && (
          <fieldset className="divide-y divide-border" disabled={save.isPending || config.isError}>
            <legend className="sr-only">{isRole ? 'Module của vai trò' : 'Module bổ sung'}</legend>
            {moduleOptions.map((module) => {
              const item = adminNav.find((entry) => entry.href === module);
              return (
                <label key={module} className="flex cursor-pointer items-center gap-3 py-3 text-[13px]">
                  <input
                    type="checkbox"
                    className="size-4 accent-teal-ink"
                    checked={selected.includes(module)}
                    onChange={(event) =>
                      setDraft(
                        event.target.checked
                          ? [...selected, module]
                          : selected.filter((value) => value !== module),
                      )
                    }
                  />
                  <span className="flex-1">{item ? t(item.label) : module}</span>
                  {!isRole && inherited.data?.includes(module) && (
                    <span className="text-xs text-text-muted">Theo vai trò</span>
                  )}
                </label>
              );
            })}
          </fieldset>
        )
      )}
    </AdminDialog>
  );
}
