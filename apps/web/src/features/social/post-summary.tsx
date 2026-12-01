'use client';

import { usePostSummary, useSummaryExperience } from '@tripflix/api-client';
import { t, vi } from '@tripflix/i18n';
import { parseSummarySections, type SummarySectionKind } from '@tripflix/utils';
import Image from 'next/image';
import { useMemo, useState } from 'react';
import styles from './post-summary.module.css';
import { LoadingDots } from '@/features/shared/loading-dots';

const copy = vi.summary;

export function CommunitySummary({ postId }: { postId: string }) {
  const flow = useSummaryExperience(postId);
  const { query, isOpen } = flow;
  const summary = query.data;
  const isResult = isOpen && summary?.status === 'ready' && !flow.isLoading;
  const emptyStatus = summary && summary.status !== 'ready' ? summary.status : null;
  return (
    <section className={styles.root} aria-label={copy.title}>
      <div className={styles.header}>
        <Image
          src={isResult ? '/brand/tripi-welcome.png' : '/brand/tripi-curious.png'}
          width={52}
          height={52}
          alt={vi.mobile.common.mascot}
        />
        <div className={styles.heading}>
          <h2>
            <span>{isResult ? copy.resultTitle : copy.title}</span>
            <span className={styles.ai}>{copy.badge}</span>
          </h2>
          <p>{isResult ? t('summary.basedOn', { count: summary.commentCount }) : copy.intro}</p>
        </div>
        {isOpen && !flow.isLoading && (
          <button type="button" className={styles.iconButton} aria-label={copy.dismiss} onClick={flow.close}>
            ×
          </button>
        )}
      </div>
      {!isOpen ? (
        <button type="button" className={styles.primary} disabled={!flow.isReady} onClick={flow.open}>
          {summary ? copy.cached : copy.open}
          <span aria-hidden="true"> ↗</span>
        </button>
      ) : flow.isLoading ? (
        <div className={styles.body}>
          <output className={styles.loading}>
            <strong>
              {query.fetchStatus === 'paused' ? copy.offline : <LoadingDots label={copy.loading} />}
            </strong>
            <span>{copy.loadingHint}</span>
            <span className={styles.skeleton} aria-hidden="true" />
            <span className={styles.skeleton} aria-hidden="true" />
          </output>
          <button type="button" className={styles.textAction} onClick={flow.cancel}>
            {copy.cancel}
          </button>
        </div>
      ) : (
        <div className={styles.body}>
          {summary?.hasSafetyWarnings && (
            <div role="note" className={styles.safety}>
              <h3>{copy.safetyTitle}</h3>
              <p>{copy.safety}</p>
            </div>
          )}
          {summary?.status === 'ready' ? (
            <p>{summary.summary}</p>
          ) : (
            !query.error && (
              <div className={styles.empty}>
                <h3>{emptyStatus ? copy[`${emptyStatus}Title`] : copy.pendingTitle}</h3>
                <p>{emptyStatus ? copy[emptyStatus] : copy.pending}</p>
                {summary?.status === 'insufficient_data' && !!summary.needed && (
                  <p>{t('summary.needed', { count: summary.needed })}</p>
                )}
              </div>
            )
          )}
          {query.error && (
            <p role="alert" className={styles.error}>
              {summary ? copy.refreshError : copy.error}
            </p>
          )}
          {(summary?.status !== 'ready' || !!query.error) && (
            <div className={styles.footer}>
              <button type="button" className={styles.textAction} onClick={flow.refresh}>
                {query.error ? copy.retry : copy.refresh}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/** Số ý mỗi mục hiện khi thu gọn; panel Reels hẹp nên chỉ 2, đủ thấy cả Khen lẫn Chê. */
const COLLAPSED_ITEMS = 2;
const SECTION_LABEL: Record<SummarySectionKind, string> = {
  pros: copy.sectionPros,
  cons: copy.sectionCons,
  gaps: copy.sectionGaps,
};

function SectionIcon({ kind }: { kind: SummarySectionKind }) {
  if (kind === 'gaps') {
    return (
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
        <path d="M12 9v4M12 17h.01" />
      </svg>
    );
  }
  // Ngón cái lên cho Khen, lật dọc thành ngón cái xuống cho Chê.
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={kind === 'cons' ? { transform: 'scale(1, -1)' } : undefined}
    >
      <path d="M7 10v12M15 5.9 14 10h5.8a2 2 0 0 1 2 2.3l-1.4 8a2 2 0 0 1-2 1.7H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.8a2 2 0 0 0 1.8-1.1L12 2a3.1 3.1 0 0 1 3 3.9Z" />
    </svg>
  );
}

/**
 * Tóm tắt bình luận ở đầu panel bình luận Reels, cùng hành vi với mobile (TF44): tự tải, chỉ hiện khi đã có
 * bản tóm tắt; đang tải, chưa đủ bình luận hay lỗi thì không hiện gì. Mỗi mục (Khen, Chê, Khác với video) một
 * dòng: icon thay cho nhãn chữ, các ý nối nhau bằng dấu chấm và tự xuống dòng khi dài; thu gọn thì mỗi mục hiện
 * {@link COLLAPSED_ITEMS} ý, bấm "Xem thêm" để đọc hết.
 */
export function ReelCommentSummary({ postId }: { postId: string }) {
  const { data: summary } = usePostSummary(postId, { autoLoad: true });
  const [isExpanded, setIsExpanded] = useState(false);
  const text = summary?.status === 'ready' ? summary.summary : null;
  const sections = useMemo(() => (text ? parseSummarySections(text) : []), [text]);

  if (!summary || sections.length === 0) return null;
  const hasMore = sections.some((section) => section.kind && section.items.length > COLLAPSED_ITEMS);
  return (
    <section className={`${styles.root} ${styles.reelCompact}`} aria-label={copy.resultTitle}>
      <div className={styles.header}>
        <Image src="/brand/tripi-welcome.png" width={32} height={32} alt={vi.mobile.common.mascot} />
        <div className={styles.heading}>
          <h2>
            <span>{copy.resultTitle}</span>
            <span className={styles.ai}>{copy.badge}</span>
          </h2>
        </div>
      </div>
      {summary.hasSafetyWarnings && (
        <div role="note" className={styles.safety}>
          <h3>{copy.safetyTitle}</h3>
          <p>{copy.safety}</p>
        </div>
      )}
      {sections.map((section, i) =>
        section.kind ? (
          <div key={i} className={`${styles.reelSection} ${styles[section.kind]}`}>
            <span className={styles.reelSectionIcon} aria-hidden="true">
              <SectionIcon kind={section.kind} />
            </span>
            <p className={styles.reelSectionText}>
              <span className={styles.srOnly}>{SECTION_LABEL[section.kind]}: </span>
              {(isExpanded ? section.items : section.items.slice(0, COLLAPSED_ITEMS))
                .map((item) => `${item}.`)
                .join(' ')}
            </p>
          </div>
        ) : (
          <p key={i} className={styles.reelText}>
            {section.items.join(' ')}
          </p>
        ),
      )}
      {hasMore && (
        <button
          type="button"
          className={styles.textAction}
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((expanded) => !expanded)}
        >
          {isExpanded ? vi.api.postShowLess : vi.api.postReadMore}
        </button>
      )}
    </section>
  );
}
