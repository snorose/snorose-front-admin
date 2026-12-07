import { useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import { CopyableValue, PaginationBar, ResultCount } from '@/shared/components';
import { Button, Table } from '@/shared/components/ui';

import { formatDateTimeWithSeconds as formatDateTime } from '@/domains/MemberInfo/utils';

import { getMemberDownloadedExamReviewsAPI } from '@/apis';

interface DownloadedExamReviewTabProps {
  encryptedUserId?: string;
  studentNumber?: string;
}

export default function DownloadedExamReviewTab({
  encryptedUserId,
}: DownloadedExamReviewTabProps) {
  const [currentPage, setCurrentPage] = useState(1);

  const PAGE_SIZE = 10;
  const { data, isPending, isError, isPaused, refetch } = useQuery({
    queryKey: ['member-downloaded-exam-reviews', encryptedUserId, currentPage],
    queryFn: ({ signal }) =>
      getMemberDownloadedExamReviewsAPI(
        encryptedUserId!,
        currentPage - 1,
        signal
      ),
    enabled: Boolean(encryptedUserId),
  });
  const pageData = data?.data ?? [];

  return (
    <div className='min-w-0'>
      {data && (
        <div className='mb-1 flex flex-wrap items-baseline justify-end gap-2'>
          <ResultCount totalCount={data.totalCount} status='ready' />
          <span className='text-muted-foreground text-xs'>최근 다운로드순</span>
        </div>
      )}
      <div className='overflow-hidden rounded-lg border border-gray-200'>
        <Table className='w-full bg-white'>
          {/* Table Header */}
          <Table.Header>
            <Table.Row>
              <Table.Head className='text-center'>번호</Table.Head>
              <Table.Head className='text-center'>id</Table.Head>
              <Table.Head className='text-center'>시험후기명</Table.Head>
              <Table.Head className='text-center'>다운로드 일시</Table.Head>
            </Table.Row>
          </Table.Header>

          {/* Table Body */}
          <Table.Body>
            {pageData.length > 0 ? (
              pageData.map((history, index) => (
                <Table.Row key={history.postId}>
                  <Table.Cell className='text-center'>
                    {(currentPage - 1) * PAGE_SIZE + index + 1}
                  </Table.Cell>
                  <Table.Cell className='text-center'>
                    <CopyableValue
                      value={history.postId}
                      label={`시험후기 ID ${history.postId}`}
                    />
                  </Table.Cell>

                  <Table.Cell className='text-center'>
                    <a
                      href={`/reviews/exam?keyword=${encodeURIComponent(history.title)}&page=1`}
                      target='_blank'
                      rel='noopener noreferrer'
                      className='text-primary underline-offset-4 hover:underline! focus-visible:underline!'
                      aria-label={`${history.title} (새 창에서 열기)`}
                    >
                      {history.title}
                    </a>
                  </Table.Cell>
                  <Table.Cell className='text-center whitespace-nowrap'>
                    {formatDateTime(history.downloadedAt)}
                  </Table.Cell>
                </Table.Row>
              ))
            ) : (
              <Table.Row>
                <Table.Cell
                  colSpan={4}
                  className='py-6 text-center text-gray-500'
                >
                  {isPaused ? (
                    '네트워크 연결을 기다리고 있습니다.'
                  ) : isPending ? (
                    '다운로드 내역을 불러오는 중입니다.'
                  ) : isError ? (
                    <div role='alert'>
                      <p>다운로드 내역을 불러오지 못했습니다.</p>
                      <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        onClick={() => void refetch()}
                      >
                        다시 시도
                      </Button>
                    </div>
                  ) : (
                    '다운로드한 시험후기 내역이 없습니다.'
                  )}
                </Table.Cell>
              </Table.Row>
            )}
          </Table.Body>
        </Table>
      </div>
      {data && data.totalPage > 1 && (
        <PaginationBar
          currentPage={currentPage}
          totalPage={data.totalPage}
          onPageChange={setCurrentPage}
        />
      )}
    </div>
  );
}
