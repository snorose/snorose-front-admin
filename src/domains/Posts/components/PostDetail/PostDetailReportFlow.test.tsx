import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { getPost, getPostReports } from '@/apis';

import { usePost } from '../../hooks/usePost';
import type { AdminGetPostResponse } from '../../types';
import PostDetailInfoPanel from './PostDetailInfoPanel';
import PostDetailReportCard from './PostDetailReportCard';

vi.mock('@/apis', () => ({ getPost: vi.fn(), getPostReports: vi.fn() }));
vi.mock('@/shared/components', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/components')>()),
  MemberInfoPopover: () => <span>작성자</span>,
}));

const post: AdminGetPostResponse = {
  postId: 10,
  encryptedUserId: 'writer',
  boardName: '함박눈방',
  title: '제목',
  content: '내용',
  commentCount: 0,
  viewCount: 0,
  likeCount: 0,
  scrapCount: 0,
  reportCount: 0,
  isNotice: false,
  isVisible: true,
  isKeywordExist: false,
  adminCommonStatuses: ['VISIBLE'],
  createdAt: '2026-11-04T12:00:00',
};

function PostReports() {
  const { post } = usePost(10);
  return (
    <>
      {post && <PostDetailInfoPanel post={post} />}
      <PostDetailReportCard postId={10} />
    </>
  );
}

it('신고 내역 새로고침 시 상세 신고수와 하단 신고 내역을 함께 갱신한다', async () => {
  const user = userEvent.setup();
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: 300000, retry: false } },
  });
  client.setQueryData(['post', 10], post);
  client.setQueryData(['postReportPosts', 10], {
    reportCount: 0,
    totalCount: 0,
    reports: [],
  });
  vi.mocked(getPost)
    .mockResolvedValueOnce(post)
    .mockResolvedValue({ ...post, reportCount: 1 });
  vi.mocked(getPostReports)
    .mockResolvedValueOnce({ reportCount: 0, totalCount: 0, reports: [] })
    .mockResolvedValue({
      reportCount: 1,
      totalCount: 1,
      reports: [
        {
          inquiryId: 100,
          subGroup: 'POST_REPORT',
          reportCause: 'POST_INSULT_OR_DEFAMATION',
          status: 'PENDING',
          counted: true,
          reporterNickname: '신고자 송이',
          reportedAt: '2026-11-04T13:00:00',
        },
      ],
    });
  render(
    <QueryClientProvider client={client}>
      <PostReports />
    </QueryClientProvider>
  );
  await screen.findByText('총 0건');
  expect(
    within(screen.getByText('신고수:').closest('span')!).getByText('0')
  ).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: '신고 내역 새로고침' }));
  expect(await screen.findByText('총 1건')).toBeInTheDocument();
  expect(
    await within(screen.getByText('신고수:').closest('span')!).findByText('1')
  ).toBeInTheDocument();
  expect(screen.getByText('신고자 송이')).toBeInTheDocument();
  client.clear();
});
