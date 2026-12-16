import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';

import { getAdminInquiryNewStatusAPI } from '@/apis/inquiries';

import { RecentPendingInquiryBadge } from './RecentPendingInquiryBadge';

vi.mock('@/apis/inquiries', () => ({
  getAdminInquiryNewStatusAPI: vi.fn(),
}));

function renderBadge() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <RecentPendingInquiryBadge />
    </QueryClientProvider>
  );
  return queryClient;
}

beforeEach(() => vi.resetAllMocks());

test.each([0, 3])(
  '재조회 실패 시 마지막 정상 개수를 유지하고 복구된 %i건을 반영한다',
  async (recoveredCount) => {
    vi.mocked(getAdminInquiryNewStatusAPI).mockResolvedValue({ newCount: 5 });
    const queryClient = renderBadge();
    const normalLabel = '최근 24시간 내 답변 전 문의 및 신고 5건';
    const badge = await screen.findByLabelText(normalLabel);
    expect(badge).toHaveTextContent('5');
    expect(badge).toHaveAttribute('title', normalLabel);

    vi.mocked(getAdminInquiryNewStatusAPI).mockRejectedValue(
      new Error('일시적인 조회 실패')
    );
    await act(async () => {
      await queryClient.invalidateQueries({ queryKey: ['inquiries'] });
    });
    await waitFor(() => {
      expect(badge).toBeInTheDocument();
      expect(badge).toHaveTextContent('5');
      expect(badge).toHaveAttribute(
        'title',
        `${normalLabel} (갱신 실패로 마지막 정상 조회 개수를 표시합니다.)`
      );
      expect(badge).toHaveAttribute(
        'aria-label',
        `${normalLabel} (갱신 실패로 마지막 정상 조회 개수를 표시합니다.)`
      );
    });

    vi.mocked(getAdminInquiryNewStatusAPI).mockResolvedValue({
      newCount: recoveredCount,
    });
    await act(async () => {
      await queryClient.invalidateQueries({ queryKey: ['inquiries'] });
    });
    if (recoveredCount === 0) {
      await waitFor(() => expect(badge).not.toBeInTheDocument());
    } else {
      const recoveredLabel = `최근 24시간 내 답변 전 문의 및 신고 ${recoveredCount}건`;
      const recoveredBadge = await screen.findByLabelText(recoveredLabel);
      expect(recoveredBadge).toHaveTextContent(String(recoveredCount));
      expect(recoveredBadge).toHaveAttribute('title', recoveredLabel);
    }
  }
);

test('정상 개수를 한 번도 받지 못한 초기 실패에서는 숫자를 표시하지 않는다', async () => {
  vi.mocked(getAdminInquiryNewStatusAPI).mockRejectedValue(
    new Error('초기 조회 실패')
  );
  const queryClient = renderBadge();
  await waitFor(() => {
    expect(
      queryClient.getQueryState(['inquiries', 'recent-pending-count'])?.status
    ).toBe('error');
  });
  expect(
    screen.queryByLabelText(/최근 24시간 내 답변 전 문의 및 신고/)
  ).toBeNull();
});
