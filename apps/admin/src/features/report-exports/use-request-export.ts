'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { readEntity } from '@tripflix/api-client';
import { reportExportsControllerRequest } from '@tripflix/api-client/core-api/analytics/analytics';
import type { RequestExportBodyDto } from '@tripflix/api-client/core-api/model/index';

export const REPORT_EXPORTS_QUERY_KEY = ['admin', 'report-exports'] as const;

/**
 * Xin xuất một file (TF123). API trả ngay (202), file tạo ở nền; http client tự gắn Idempotency-Key cho lệnh ghi
 * nên bấm đúp hay mạng gửi lại không tạo hai job.
 */
export function useRequestExport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: RequestExportBodyDto) =>
      readEntity((await reportExportsControllerRequest(body)).data, ['export', 'deduplicated']),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: REPORT_EXPORTS_QUERY_KEY }),
  });
}
