import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  MemberInfoPopover,
  PaginationBar,
  SectionTitleWithCount,
  StatusBadge,
} from '@/shared/components';
import { Table } from '@/shared/components/ui';
import { useStableTotalCount, useStableTotalPage } from '@/shared/hooks';
import { cn } from '@/shared/lib';
import { clampOneBasedPage } from '@/shared/utils';

import { useExamReviews } from '@/domains/Reviews/hooks';
import type {
  ExamReview,
  ExamReviewSearchParams,
} from '@/domains/Reviews/types';
import { getExamReviewProcessStatusLabel } from '@/domains/Reviews/utils';

import { ExamConfirmStatusBadge } from './ExamConfirmStatusBadge';
import { ExamDiscussionStatusBadge } from './ExamDiscussionStatusBadge';
import { ExamReviewProcessStatusBadge } from './ExamReviewProcessStatusBadge';
import {
  ExamTableEmpty,
  ExamTableEmptyRows,
  ExamTableSkeleton,
} from './ExamTableFallback';

// 페이지네이션 설정
const ITEMS_PER_PAGE = 10;

interface ExamReviewTableColumn {
  key: keyof ExamReview;
  label: string;
  width?: string;
  render?: (review: ExamReview) => ReactNode;
}

const renderReportedStatusBadge = (review: ExamReview) => {
  if (!review.isReported) return null;

  const label = `신고 ${review.reportCount}`;

  return <StatusBadge tone='warning'>{label}</StatusBadge>;
};

const renderProcessStatusBadge = (review: ExamReview) => {
  const statusLabels = review.processStatuses.map(
    getExamReviewProcessStatusLabel
  );
  const reportLabel = review.isReported ? `신고 ${review.reportCount}` : null;
  const label = [reportLabel, ...statusLabels].filter(Boolean).join(', ');

  return (
    <div className='flex flex-wrap gap-1' title={label}>
      {review.isReported && (
        <div className='shrink-0'>{renderReportedStatusBadge(review)}</div>
      )}
      {review.processStatuses.map((status) => (
        <ExamReviewProcessStatusBadge
          key={status}
          status={status}
          className='shrink-0'
        />
      ))}
    </div>
  );
};

const EXAM_REVIEW_TABLE_COLUMNS: ExamReviewTableColumn[] = [
  { key: 'id', label: '게시글 ID', width: '80px' },
  {
    key: 'status',
    label: '확인여부',
    width: '90px',
    render: (review: ExamReview) => (
      <ExamConfirmStatusBadge
        status={review.status}
        className='justify-center'
      />
    ),
  },
  { key: 'reviewTitle', label: '시험후기명', width: '300px' },
  {
    key: 'userDisplay',
    label: '작성자',
    width: '120px',
    render: (review) =>
      review.encryptedUserId && review.userDisplay ? (
        <MemberInfoPopover
          key={review.encryptedUserId}
          encryptedUserId={review.encryptedUserId}
          displayName={review.userDisplay}
        />
      ) : (
        review.userDisplay
      ),
  },
  {
    key: 'isDiscussed',
    label: '논의 여부',
    width: '100px',
    render: (review: ExamReview) => (
      <ExamDiscussionStatusBadge isDiscussed={review.isDiscussed} />
    ),
  },
  {
    key: 'processStatuses',
    label: '관리 상태',
    width: '120px',
    render: renderProcessStatusBadge,
  },
  {
    key: 'uploadTime',
    label: '작성 일시',
    width: '150px',
  },
];

interface ExamTableProps {
  titleId?: string;
  data?: ExamReview[];
  onRowSelect?: (review: ExamReview | null) => void;
  refreshKey?: number;
  selectedId?: number | null;
  searchParams?: ExamReviewSearchParams;
  currentPage?: number;
  onPageChange?: (page: number) => void;
}

export default function ExamTable({
  titleId,
  data: propData,
  onRowSelect,
  refreshKey,
  selectedId,
  searchParams = {},
  currentPage: propCurrentPage,
  onPageChange: propOnPageChange,
}: ExamTableProps) {
  const lastSelectedIdRef = useRef<number | null>(null);
  const [internalPage, setInternalPage] = useState(1);

  const currentPage = propCurrentPage ?? internalPage;

  const setCurrentPage = useCallback(
    (page: number) => {
      if (propOnPageChange) {
        propOnPageChange(page);
      } else {
        setInternalPage(page);
      }
    },
    [propOnPageChange]
  );

  const hasProvidedData = propData !== undefined;
  const {
    data: queryData,
    isLoading: isQueryLoading,
    isFetching,
    error,
  } = useExamReviews({
    page: currentPage,
    startDate: searchParams.startDate,
    endDate: searchParams.endDate,
    keywordAuthor: searchParams.keywordAuthor,
    keywordPost: searchParams.keywordPost,
    sort: searchParams.sort,
    lectureYear: searchParams.lectureYear,
    semester: searchParams.semester,
    examType: searchParams.examType,
    isConfirmed: searchParams.isConfirmed,
    isDiscussed: searchParams.isDiscussed,
    isReported: searchParams.isReported,
    statuses: searchParams.statuses,
    enabled: !hasProvidedData,
    refreshKey, // refreshKey를 queryKey에 포함시켜 자동 refetch
  });

  const currentPageData = useMemo<ExamReview[]>(
    () => propData ?? queryData?.data ?? [],
    [propData, queryData?.data]
  );
  const isLoading = !hasProvidedData && isQueryLoading;
  const responseTotalPage = hasProvidedData ? undefined : queryData?.totalPage;
  const totalPage = useStableTotalPage(responseTotalPage, currentPage);
  const totalCount = useStableTotalCount(
    hasProvidedData ? undefined : queryData?.totalCount,
    { searchParams, hasProvidedData }
  );
  const columnCount = EXAM_REVIEW_TABLE_COLUMNS.length;

  useEffect(() => {
    if (isLoading || responseTotalPage === undefined) return;

    const validPage = clampOneBasedPage(currentPage, responseTotalPage);
    if (validPage !== currentPage) setCurrentPage(validPage);
  }, [currentPage, isLoading, responseTotalPage, setCurrentPage]);

  // 선택된 행이 있으면 업데이트된 데이터로 자동 선택
  useEffect(() => {
    if (selectedId && onRowSelect && currentPageData.length > 0) {
      if (lastSelectedIdRef.current === selectedId) {
        return;
      }

      const updatedReview = currentPageData.find(
        (review: ExamReview) => review.id === selectedId
      );
      if (updatedReview) {
        lastSelectedIdRef.current = selectedId;
        onRowSelect(updatedReview);
      }
    } else if (!selectedId) {
      lastSelectedIdRef.current = null;
    }
  }, [selectedId, currentPageData, onRowSelect]);

  return (
    <div className='flex min-w-0 flex-col gap-1'>
      <SectionTitleWithCount
        title='시험후기 목록'
        titleId={titleId}
        totalCount={totalCount}
        status={
          hasProvidedData
            ? 'ready'
            : isLoading || isFetching
              ? 'loading'
              : error
                ? 'error'
                : 'ready'
        }
      />

      <div className='w-full overflow-x-auto rounded-lg border'>
        <Table className='w-full min-w-[1020px] table-fixed bg-white text-[13px] shadow'>
          <colgroup>
            {EXAM_REVIEW_TABLE_COLUMNS.map((column) => (
              <col key={column.key} style={{ width: column.width }} />
            ))}
          </colgroup>

          <Table.Header className='z-10 h-[40px] shadow-sm [&_tr]:border-b'>
            <Table.Row>
              {EXAM_REVIEW_TABLE_COLUMNS.map((column) => (
                <Table.Head
                  key={column.key}
                  className={cn(
                    'relative cursor-pointer overflow-hidden text-ellipsis whitespace-nowrap',
                    column.key === 'isDiscussed' && 'pl-6',
                    (column.key === 'id' ||
                      column.key === 'status' ||
                      column.key === 'uploadTime') &&
                      'text-center'
                  )}
                >
                  {column.label}
                </Table.Head>
              ))}
            </Table.Row>
          </Table.Header>

          <Table.Body>
            {isLoading ? (
              <ExamTableSkeleton
                itemsPerPage={ITEMS_PER_PAGE}
                columnCount={columnCount}
              />
            ) : currentPageData.length === 0 ? (
              <ExamTableEmpty columnCount={columnCount} />
            ) : (
              <>
                {currentPageData.map((review: ExamReview) => {
                  return (
                    <Table.Row
                      key={review.id}
                      className={cn(
                        'hover:cursor-pointer',
                        selectedId === review.id &&
                          'bg-blue-100 hover:bg-blue-100'
                      )}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (selectedId === review.id) {
                          onRowSelect?.(null);
                        } else {
                          onRowSelect?.(review);
                        }
                      }}
                    >
                      {EXAM_REVIEW_TABLE_COLUMNS.map((column) => (
                        <Table.Cell
                          key={column.key}
                          variant={
                            column.key === 'id'
                              ? 'numeric-id'
                              : column.key === 'uploadTime'
                                ? 'date-time'
                                : undefined
                          }
                          title={
                            column.key === 'id' ? String(review.id) : undefined
                          }
                          className={cn(
                            'whitespace-nowrap',
                            column.key !== 'processStatuses' && 'h-[40px]',
                            column.key !== 'id' &&
                              column.key !== 'processStatuses' &&
                              'overflow-hidden text-ellipsis',
                            column.key === 'reviewTitle' && 'font-medium',
                            column.key === 'isDiscussed' && 'pl-6',
                            (column.key === 'id' ||
                              column.key === 'status' ||
                              column.key === 'uploadTime') &&
                              'text-center',
                            column.key === 'processStatuses' &&
                              'min-w-[120px] overflow-visible whitespace-normal'
                          )}
                        >
                          {column.render
                            ? column.render(review)
                            : (review[
                                column.key as keyof ExamReview
                              ] as string)}
                        </Table.Cell>
                      ))}
                    </Table.Row>
                  );
                })}
                <ExamTableEmptyRows
                  count={ITEMS_PER_PAGE - currentPageData.length}
                  columnCount={columnCount}
                />
              </>
            )}
          </Table.Body>
        </Table>
      </div>

      <PaginationBar
        currentPage={currentPage}
        onPageChange={setCurrentPage}
        totalPage={totalPage}
      />
    </div>
  );
}
