import type { Metadata } from 'next';
import { vi } from '@tripflix/i18n';
import { LegalPage } from '@/features/legal/legal-page';

const copy = vi.communityPolicies;

export const metadata: Metadata = {
  title: `${copy.enforcement.title} | Tripflix`,
  description: copy.enforcement.intro,
};

export default function Page() {
  return (
    <LegalPage
      copy={copy.enforcement}
      idPrefix="enforcement"
      related={{
        label: copy.related,
        links: [
          { href: '/quy-tac-cong-dong', label: copy.guidelines.title },
          { href: '/account/moderation', label: copy.statusLink },
          { href: 'mailto:tripflixandgo@gmail.com', label: copy.contact },
        ],
      }}
    />
  );
}
