import type { Metadata } from 'next';
import { vi } from '@tripflix/i18n';
import { LegalPage } from '@/features/legal/legal-page';

const copy = vi.communityPolicies;

export const metadata: Metadata = {
  title: `${copy.guidelines.title} | Tripflix`,
  description: copy.guidelines.intro,
};

export default function Page() {
  return (
    <LegalPage
      copy={copy.guidelines}
      idPrefix="community"
      related={{
        label: copy.related,
        links: [
          { href: '/chinh-sach-kiem-duyet', label: copy.enforcement.title },
          { href: '/dieu-khoan-su-dung', label: vi.terms.title },
        ],
      }}
    />
  );
}
