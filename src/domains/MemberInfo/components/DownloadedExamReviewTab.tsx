import { useState } from 'react';

import { useQuery } from '@tanstack/react-query';
import { Copy, ExternalLink } from 'lucide-react';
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

  const handleGoToReview = (title: string) => {
    const keyword = encodeURIComponent(title);
    const url = `/reviews/exam?keyword=${keyword}&page=1`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className='no-scrollbar scroll-hidden overflow-x-scroll'>
      {data && (
        <p className='text-muted-foreground mb-3 text-sm'>
          전체 {data.totalCount.toLocaleString()}건 · 최근 다운로드순
        </p>
      )}
      <Table className='w-full border-separate border-spacing-0 rounded-lg border-2 border-solid [&_td]:border-r [&_td]:border-b [&_th]:border-r [&_th]:border-b'>
        {/* Table Header */}
        <Table.Header className='z-10 shadow-sm'>
          <Table.Row>
            <Table.Head className='text-center'>번호</Table.Head>
            <Table.Head className='text-center'>id</Table.Head>
            <Table.Head className='text-center'>시험후기명</Table.Head>
            <Table.Head className='text-center'>다운로드 일시</Table.Head>
            <Table.Head className='text-center'>시험후기관리</Table.Head>
          </Table.Row>
        </Table.Header>

        {/* Table Body */}
        <Table.Body className='bg-white'>
          {pageData.length > 0 ? (
            pageData.map((history, index) => (
              <Table.Row
                key={history.postId}
                className='border-b-1 hover:bg-gray-100'
              >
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
                      <Copy className='h-4 w-4' />
                    </Button>
                  </div>
                </Table.Cell>

                <Table.Cell className='text-center'>{history.title}</Table.Cell>
                <Table.Cell className='text-center whitespace-nowrap'>
                  {formatDateTime(history.downloadedAt)}
                </Table.Cell>
                <Table.Cell className='text-center'>
                  <Button
                    type='button'
                    variant='ghost'
                    size='icon-sm'
                    onClick={() => handleGoToReview(history.title)}
                    aria-label={`${history.title} 시험후기 바로가기`}
                  >
                    <ExternalLink className='h-4 w-4' />
                  </Button>
                </Table.Cell>
              </Table.Row>
            ))
          ) : (
            <Table.Row>
              <Table.Cell
                colSpan={5}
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
