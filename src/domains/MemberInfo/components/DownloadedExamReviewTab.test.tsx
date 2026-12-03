import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import { getMemberDownloadedExamReviewsAPI } from '@/apis';

import DownloadedExamReviewTab from './DownloadedExamReviewTab';

vi.mock('@/apis', () => ({ getMemberDownloadedExamReviewsAPI: vi.fn() }));

test('회원 ID와 0부터 시작하는 페이지로 조회하고 다운로드 일시와 다음 페이지를 표시한다', async () => {
  const api = vi.mocked(getMemberDownloadedExamReviewsAPI);
  api.mockImplementation(async (_id, page) => ({
    hasNext: page === 0,
    totalPage: 2,
    totalCount: 11,
    data: [
      {
        postId: page + 1,
        title: `시험후기 ${page}`,
        downloadedAt: '2026-11-29 13:37:00',
      },
    ],
  }));
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <DownloadedExamReviewTab encryptedUserId='member-id' />
    </QueryClientProvider>
  );
  expect(await screen.findByText('시험후기 0')).toBeInTheDocument();
  expect(screen.getByText('2026-11-29 13:37:00')).toBeInTheDocument();
  expect(api).toHaveBeenCalledWith('member-id', 0, expect.any(AbortSignal));
  fireEvent.click(screen.getByRole('link', { name: '2' }));
  expect(await screen.findByText('시험후기 1')).toBeInTheDocument();
  await waitFor(() =>
    expect(api).toHaveBeenCalledWith('member-id', 1, expect.any(AbortSignal))
  );
});
