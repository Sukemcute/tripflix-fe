'use client';

import {
  emailUpdateSubscriptionControllerGetSubscription,
  emailUpdateSubscriptionControllerSetSubscription,
} from '@tripflix/api-client/core-api/email-updates/email-updates';
import { vi } from '@tripflix/i18n';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiErrorNotice } from '@/features/shared/api-state';
import { LoadingDots } from '@/features/shared/loading-dots';

const copy = vi.emailUpdates;

export function AccountEmailUpdates({ userId, isVerified }: { userId: string; isVerified: boolean }) {
  const queryKey = ['account', 'email-updates', userId] as const;
  const client = useQueryClient();
  const preference = useQuery({
    queryKey,
    queryFn: async ({ signal }) => (await emailUpdateSubscriptionControllerGetSubscription({ signal })).data,
  });
  const update = useMutation({
    mutationFn: async (isSubscribed: boolean) =>
      (await emailUpdateSubscriptionControllerSetSubscription({ isSubscribed })).data,
    onSuccess: (value) => {
      client.setQueryData(queryKey, value);
    },
  });
  const isSubscribed = preference.data?.isSubscribed;

  return (
    <section className="profile-card" aria-labelledby="account-email-updates">
      <header className="profile-card-header">
        <div>
          <h2 id="account-email-updates">{copy.title}</h2>
          <p className="auth-hint">{copy.accountDescription}</p>
        </div>
      </header>
      {preference.isPending && <LoadingDots isBlock />}
      <ApiErrorNotice error={preference.error} />
      {preference.isError && (
        <button type="button" className="secondary-button" onClick={() => void preference.refetch()}>
          {vi.api.retry}
        </button>
      )}
      {isSubscribed !== undefined && (
        <div className="profile-stack">
          <div>
            <output>{isSubscribed ? copy.subscribed : copy.unsubscribed}</output>
            {!isVerified && <p className="auth-hint">{copy.verifyHint}</p>}
          </div>
          <div className="profile-actions">
            <button
              type="button"
              className={isSubscribed ? 'secondary-button' : 'primary-button'}
              disabled={update.isPending}
              onClick={() => update.mutate(!isSubscribed)}
            >
              {update.isPending
                ? vi.adminOperations.saving
                : isSubscribed
                  ? copy.unsubscribe
                  : copy.subscribe}
            </button>
          </div>
          <ApiErrorNotice error={update.error} />
        </div>
      )}
    </section>
  );
}
