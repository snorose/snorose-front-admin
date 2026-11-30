import type { PropsWithChildren } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, expect, test, vi } from 'vitest';

import type {
  InquiryComment,
  InquiryDetail,
  InquiryStatus,
} from '@/shared/types';

import {
  deleteInquiryCommentAPI,
  getAdminInquiryCommentsAPI,
  getAdminInquiryDetailAPI,
  updateAdminInquiryStatusAPI,
} from '@/apis/inquiries';

import { useDeleteInquiryComment } from './useDeleteInquiryComment';

vi.mock('@/apis/inquiries', () => ({
  deleteInquiryCommentAPI: vi.fn(),
  getAdminInquiryCommentsAPI: vi.fn(),
  getAdminInquiryDetailAPI: vi.fn(),
  updateAdminInquiryStatusAPI: vi.fn(),
}));
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));

const reply: InquiryComment = {
  id: 2,
  postId: 10,
  userRoleId: 4,
  userDisplay: '다른 관리자',
  isWriter: false,
  isWriterWithdrawn: false,
  content: '답변',
  createdAt: '2026-11-30T12:00:00',
  updatedAt: null,
  isVisible: true,
  isUpdated: false,
  isDeleted: false,
  children: [],
};
function renderDelete() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  client.setQueryData(['inquiries', { page: 0 }], { data: [] });
  client.setQueryData(['inquiryDetail', 10], { status: 'COMPLETED' });
  function Wrapper({ children }: PropsWithChildren) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  }
  return {
    ...renderHook(() => useDeleteInquiryComment(10), { wrapper: Wrapper }),
    client,
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(deleteInquiryCommentAPI).mockResolvedValue({
    ...reply,
    id: 1,
    isDeleted: true,
    parentId: null,
  });
  vi.mocked(getAdminInquiryCommentsAPI).mockResolvedValue({
    hasNext: false,
    data: [],
  });
  vi.mocked(getAdminInquiryDetailAPI).mockResolvedValue({
    status: 'COMPLETED',
  } as InquiryDetail);
  vi.mocked(updateAdminInquiryStatusAPI).mockResolvedValue({ inquiryId: 10 });
});

test.each([
  ['남은 댓글 없음', []],
  ['일반 사용자 댓글만 남음', [{ ...reply, userRoleId: 2 }]],
  [
    '삭제되거나 숨김 상태인 관리자 답변만 남음',
    [
      { ...reply, isDeleted: true },
      { ...reply, id: 3, isVisible: false },
    ],
  ],
])(
  '%s이면 마지막 관리자 답변 삭제 후 답변 전으로 갱신한다',
  async (_, comments) => {
    vi.mocked(getAdminInquiryCommentsAPI).mockResolvedValue({
      hasNext: false,
      data: comments as InquiryComment[],
    });
    const { result, client } = renderDelete();
    await act(async () => {
      await result.current.mutateAsync(1);
    });
    expect(updateAdminInquiryStatusAPI).toHaveBeenCalledExactlyOnceWith(10, {
      status: 'PENDING',
    });
    expect(
      client.getQueryState(['inquiries', { page: 0 }])?.isInvalidated
    ).toBe(true);
  }
);

test.each([
  ['다른 관리자의 답변', [reply]],
  [
    '일반 사용자 댓글 아래 관리자의 대댓글',
    [{ ...reply, id: 3, userRoleId: 2, children: [reply] }],
  ],
])('%s이 남으면 답변 완료를 유지한다', async (_, comments) => {
  vi.mocked(getAdminInquiryCommentsAPI).mockResolvedValue({
    hasNext: false,
    data: comments as InquiryComment[],
  });
  const { result } = renderDelete();
  await act(async () => {
    await result.current.mutateAsync(1);
  });
  expect(updateAdminInquiryStatusAPI).not.toHaveBeenCalled();
});

test.each(['PENDING', 'WITHDRAWN', 'HOLD'] as InquiryStatus[])(
  '현재 상태가 %s이면 자동 변경하지 않는다',
  async (status) => {
    vi.mocked(getAdminInquiryDetailAPI).mockResolvedValue({
      status,
    } as InquiryDetail);
    const { result } = renderDelete();
    await act(async () => {
      await result.current.mutateAsync(1);
    });
    expect(updateAdminInquiryStatusAPI).not.toHaveBeenCalled();
  }
);

test('삭제에 실패하면 댓글 조회나 상태 변경을 실행하지 않는다', async () => {
  vi.mocked(deleteInquiryCommentAPI).mockRejectedValue(new Error('삭제 실패'));
  const { result } = renderDelete();
  await act(async () => {
    await expect(result.current.mutateAsync(1)).rejects.toThrow('삭제 실패');
  });
  expect(getAdminInquiryCommentsAPI).not.toHaveBeenCalled();
  expect(updateAdminInquiryStatusAPI).not.toHaveBeenCalled();
});

test('삭제 후 댓글 조회가 실패하면 상태를 추정하지 않고 부분 실패를 알린다', async () => {
  vi.mocked(getAdminInquiryCommentsAPI).mockRejectedValue(
    new Error('조회 실패')
  );
  const { result } = renderDelete();
  await act(async () => {
    await result.current.mutateAsync(1);
  });
  expect(updateAdminInquiryStatusAPI).not.toHaveBeenCalled();
  expect(toast.error).toHaveBeenCalledWith(
    expect.stringContaining('댓글은 삭제되었지만')
  );
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
});
