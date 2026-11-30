import { vi } from '@tripflix/i18n';
import { LegalPage } from './legal-page';

/** Trang điều khoản sử dụng (/dieu-khoan-su-dung), người dùng đồng ý khi đăng ký (TF06O). */
export function TermsPage() {
  const copy = vi.communityPolicies;
  return (
    <LegalPage
      copy={vi.terms}
      idPrefix="terms"
      related={{
        label: copy.related,
        links: [
          { href: '/quy-tac-cong-dong', label: copy.guidelines.title },
          { href: '/chinh-sach-kiem-duyet', label: copy.enforcement.title },
        ],
      }}
    />
  );
}
