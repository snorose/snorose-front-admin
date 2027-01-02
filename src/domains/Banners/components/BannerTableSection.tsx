import type { ReactNode } from 'react';

import { TableStateRow } from '@/shared/components';
import { Table } from '@/shared/components/ui';

import type { BannerTableColumn } from '@/domains/Banners/constants';

interface BannerTableSectionProps {
  ariaLabel: string;
  title: string;
  count: number;
  headerRight?: ReactNode;
  /** 헤더와 테이블 사이에 꽂는 확장 슬롯 (예: 순서 변경 확인 바) */
  topBanner?: ReactNode;
  columns: readonly BannerTableColumn[];
  isEmpty: boolean;
  emptyMessage: string;
  children: ReactNode;
}

/** 배너 목록 카드 공통 래퍼: 섹션 헤더, 컬럼 헤더, 빈 상태 행을 담당합니다. */
export function BannerTableSection({
  ariaLabel,
  title,
  count,
  headerRight,
  topBanner,
  columns,
  isEmpty,
  emptyMessage,
  children,
}: BannerTableSectionProps) {
  return (
    <section
      aria-label={ariaLabel}
      className='bg-background overflow-hidden rounded-lg border'
    >
      <div className='flex items-center justify-between border-b px-4 py-3'>
        <h2 className='text-sm font-semibold'>
          {title} ({count})
        </h2>
        {headerRight}
      </div>

      {topBanner}

      <div className='overflow-x-auto'>
        <Table className='text-[13px]'>
          <Table.Header>
            <Table.Row>
              {columns.map(({ key, label, srOnly, headClassName }) => (
                <Table.Head key={key} className={headClassName}>
                  {srOnly ? <span className='sr-only'>{label}</span> : label}
                </Table.Head>
              ))}
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {isEmpty ? (
              <TableStateRow
                state='empty'
                colSpan={columns.length}
                message={emptyMessage}
              />
            ) : (
              children
            )}
          </Table.Body>
        </Table>
      </div>
    </section>
  );
}
