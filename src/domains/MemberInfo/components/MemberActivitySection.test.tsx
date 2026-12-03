import { MemoryRouter } from 'react-router-dom';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { getMemberDownloadedExamReviewsAPI } from '@/apis';

import MemberActivitySection from './MemberActivitySection';

vi.mock('@/apis', () => ({ getMemberDownloadedExamReviewsAPI: vi.fn() }));

describe('MemberActivitySection', () => {
  test('닉네임을 작성자 키워드로 사용해 게시글, 댓글, 시험후기 관리 화면에 연결한다', () => {
    render(
      <MemoryRouter>
        <MemberActivitySection nickname='snowrose' />
      </MemoryRouter>
    );

    expect(
      screen.getByRole('link', { name: /작성한 게시글 조회/ })
    ).toHaveAttribute('href', '/posts/manage?keywordAuthor=snowrose&page=1');
    expect(
      screen.getByRole('link', { name: /작성한 댓글 조회/ })
    ).toHaveAttribute(
      'href',
      '/posts/comments?searchScope=CONTENT&keywordAuthor=snowrose&page=1'
    );
    expect(
      screen.getByRole('link', { name: /작성한 시험후기 조회/ })
    ).toHaveAttribute('href', '/reviews/exam?keywordAuthor=snowrose&page=1');
  });

  test('아직 연결되지 않은 활동 항목은 비활성 상태로 표시한다', () => {
    render(
      <MemoryRouter>
        <MemberActivitySection nickname='snowrose' />
      </MemoryRouter>
    );

    expect(screen.getAllByRole('button')).toHaveLength(3);
    screen.getAllByRole('button').forEach((button) => {
      expect(button).toBeDisabled();
    });
  });
});

test('다운로드 내역 모달에서 2페이지를 본 뒤 다시 열면 첫 페이지로 돌아온다', async () => {
  const user = userEvent.setup();
  vi.mocked(getMemberDownloadedExamReviewsAPI).mockImplementation(
    async (_id, page) => ({
      hasNext: page === 0,
      totalPage: 2,
      totalCount: 11,
      data: [
        {
          postId: page + 1,
          title: `시험후기 ${page + 1}페이지`,
          downloadedAt: '2026-11-29 13:37:00',
        },
      ],
    })
  );
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <MemberActivitySection
          nickname='snowrose'
          encryptedUserId='member-id'
        />
      </MemoryRouter>
    </QueryClientProvider>
  );

  await user.click(
    screen.getByRole('button', { name: '다운로드 받은 시험후기' })
  );
  let dialog = within(screen.getByRole('dialog'));
  expect(await dialog.findByText('시험후기 1페이지')).toBeInTheDocument();
  await user.click(dialog.getByRole('link', { name: '2' }));
  expect(await dialog.findByText('시험후기 2페이지')).toBeInTheDocument();
  expect(dialog.getByRole('link', { name: '2' })).toHaveAttribute(
    'aria-current',
    'page'
  );

  await user.click(dialog.getByRole('button', { name: '창 닫기' }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  );
  await user.click(
    screen.getByRole('button', { name: '다운로드 받은 시험후기' })
  );
  dialog = within(screen.getByRole('dialog'));
  expect(await dialog.findByText('시험후기 1페이지')).toBeInTheDocument();
  expect(dialog.queryByText('시험후기 2페이지')).not.toBeInTheDocument();
  expect(dialog.getByRole('link', { name: '1' })).toHaveAttribute(
    'aria-current',
    'page'
  );
  expect(dialog.getByRole('link', { name: '2' })).not.toHaveAttribute(
    'aria-current'
  );
});
