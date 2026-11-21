import { Loader2, RefreshCw } from 'lucide-react';

import type { AdminReportHistory } from '@/shared/types/report-history';
import { formatDateTimeToMinutes } from '@/shared/utils';

import { StatusBadge } from './StatusBadge';
import { Button } from './ui';

interface ReportHistoryCardProps {
  title: string;
  emptyMessage: string;
  reportsList: AdminReportHistory[];
  totalCount: number;
  reportCount?: number;
  isLoading: boolean;
  isError: boolean;
  isFetching?: boolean;
  onRefresh?: () => void;
}

export function ReportHistoryCard({
  title,
  emptyMessage,
  reportsList,
  totalCount,
  reportCount,
  isLoading,
  isError,
  isFetching = false,
  onRefresh,
}: ReportHistoryCardProps) {
  return (
    <div className='flex flex-col gap-4 rounded-lg border border-gray-200 bg-white p-5 shadow-sm'>
      <div className='flex items-center justify-between gap-2'>
        <h3 className='text-[14px] font-bold text-gray-900'>{title}</h3>
        <div className='flex items-center gap-1'>
          {!isLoading && !isError && (
            <StatusBadge tone='danger'>
              {reportCount === undefined
                ? `총 ${totalCount}건`
                : `신고 수 ${reportCount}건 · 전체 내역 ${totalCount}건`}
            </StatusBadge>
          )}
          {onRefresh && (
            <Button
              type='button'
              variant='ghost'
              size='icon-sm'
              aria-label={`${title} 새로고침`}
              disabled={isFetching}
              onClick={onRefresh}
            >
              <RefreshCw
                className={isFetching ? 'size-4 animate-spin' : 'size-4'}
                aria-hidden='true'
              />
            </Button>
          )}
        </div>
      </div>
      {isLoading ? (
        <div className='flex items-center justify-center gap-2 py-4 text-xs text-gray-400'>
          <Loader2 className='h-4 w-4 animate-spin text-blue-600' />
          신고 내역을 불러오는 중입니다.
        </div>
      ) : isError ? (
        <div className='py-4 text-center text-xs text-red-500'>
          신고 내역을 불러오지 못했습니다.
        </div>
      ) : reportsList.length === 0 ? (
        <div className='py-4 text-center text-xs text-gray-400'>
          {emptyMessage}
        </div>
      ) : (
        <div className='flex flex-col gap-3 text-xs leading-relaxed'>
          {reportsList.map((item, index) => (
            <div
              key={`${item.reportedAt}-${item.reporterNickname}-${index}`}
              className='flex flex-col gap-1.5 border-b border-gray-50 pb-3 last:border-none last:pb-0'
            >
              <div className='grid grid-cols-[4.5rem_minmax(0,1fr)] gap-2'>
                <span className='font-medium text-gray-700'>신고자</span>
                <span className='font-semibold text-gray-700'>
                  {item.reporterNickname}
                </span>
              </div>
              <div className='grid grid-cols-[4.5rem_minmax(0,1fr)] gap-2'>
                <span className='font-medium text-gray-700'>날짜</span>
                <span className='text-gray-600'>
                  {formatDateTimeToMinutes(item.reportedAt)}
                </span>
              </div>
              <div className='grid grid-cols-[4.5rem_minmax(0,1fr)] gap-2'>
                <span className='font-medium text-gray-700'>사유</span>
                <span className='font-semibold text-red-600'>
                  {item.reason}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
