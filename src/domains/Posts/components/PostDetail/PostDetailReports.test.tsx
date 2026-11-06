import {
  QueryClient,
  QueryClientProvider,
  focusManager,
} from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getCommentReports, getPostReports } from '@/apis';

import PostDetailCommentReportCard from './PostDetailCommentReportCard';
import PostDetailReportCard from './PostDetailReportCard';

vi.mock('@/apis', () => ({
  getPostReports: vi.fn(),
  getCommentReports: vi.fn(),
}));

const report = {
  reason: 'POST_PERSONAL_ABUSE',
  reporterNickname: '신고자 송이',
  reportedAt: '2026-11-04T12:30:00',
};

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
        retry: false,
      },
    },
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  focusManager.setFocused(false);
});
afterEach(() => focusManager.setFocused(undefined));

describe.each([
  {
    target: '게시글',
    key: 'postReports',
    fetch: getPostReports,
    renderCard: () => <PostDetailReportCard postId={10} />,
    refresh: '신고 내역 새로고침',
    related: [['post', 10], ['posts']],
  },
  {
    target: '댓글',
    key: 'commentReports',
    fetch: getCommentReports,
    renderCard: () => <PostDetailCommentReportCard commentId={10} />,
    refresh: '댓글 신고 내역 새로고침',
    related: [['postComments'], ['comments']],
  },
])('$target 신고 내역', ({ key, fetch, renderCard, refresh, related }) => {
  it('5분 캐시에 신고 0건이 남아 있어도 진입 시 최신 건수와 내역을 조회한다', async () => {
    const client = createClient();
    client.setQueryData([key, 10], { totalCount: 0, reports: [] });
    vi.mocked(fetch).mockResolvedValue({ totalCount: 1, reports: [report] });
    render(
      <QueryClientProvider client={client}>{renderCard()}</QueryClientProvider>
    );

    expect(await screen.findByText('신고자 송이')).toBeInTheDocument();
    expect(screen.getByText('총 1건')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith(10);
    client.clear();
  });

  it('다른 화면에서 돌아오면 신고 내역을 다시 조회한다', async () => {
    const client = createClient();
    vi.mocked(fetch)
      .mockResolvedValueOnce({ totalCount: 0, reports: [] })
      .mockResolvedValue({ totalCount: 1, reports: [report] });
    render(
      <QueryClientProvider client={client}>{renderCard()}</QueryClientProvider>
    );
    await screen.findByText('총 0건');

    await act(async () => focusManager.setFocused(true));
    expect(await screen.findByText('총 1건')).toBeInTheDocument();
    expect(screen.getByText('신고자 송이')).toBeInTheDocument();
    client.clear();
  });

  it('조회 실패를 0건으로 표시하지 않으며 새로고침 시 신고수 관련 쿼리도 갱신한다', async () => {
    const user = userEvent.setup();
    const client = createClient();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    vi.mocked(fetch)
      .mockRejectedValueOnce(new Error('조회 실패'))
      .mockResolvedValue({ totalCount: 1, reports: [report] });
    render(
      <QueryClientProvider client={client}>{renderCard()}</QueryClientProvider>
    );
    await screen.findByText('신고 내역을 불러오지 못했습니다.');
    expect(screen.queryByText('총 0건')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: refresh }));
    expect(await screen.findByText('총 1건')).toBeInTheDocument();
    for (const queryKey of related)
      expect(invalidate).toHaveBeenCalledWith({ queryKey });
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    client.clear();
  });
});
