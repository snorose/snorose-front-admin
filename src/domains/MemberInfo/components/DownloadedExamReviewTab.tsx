import { useState } from 'react';

import { useQuery } from '@tanstack/react-query';
import { Copy } from 'lucide-react';
import { toast } from 'sonner';

import { PaginationBar } from '@/shared/components';
import { Button, Table } from '@/shared/components/ui';

import { getMemberDownloadedExamReviewsAPI } from '@/apis';

import { formatDateTime } from '../utils/formatDateTime';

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

  const handleCopy = async (postId: number) => {
    try {
      await navigator.clipboard.writeText(String(postId));
      toast.success('복사되었습니다.');
    } catch {
      toast.error('복사하지 못했습니다. 다시 시도해주세요.');
    }
  };

  return (
    <div className='min-w-0'>
      {data && (
        <p className='text-muted-foreground mb-1 text-right text-xs'>
          전체 {data.totalCount.toLocaleString()}건 · 최근 다운로드순
        </p>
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
                    <div className='flex items-center justify-center gap-1'>
                      <span>{history.postId}</span>
                      <Button
                        type='button'
                        variant='ghost'
                        size='icon-sm'
                        onClick={() => handleCopy(history.postId)}
                        aria-label={`시험후기 ID ${history.postId} 복사`}
                      >
                        <Copy className='size-3.5' />
                      </Button>
                    </div>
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
