import type { ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { bulkDeletePosts } from '@/apis';

import { usePostTableState } from './usePostTableState';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    warning: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('@/apis', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/apis')>()),
  bulkDeletePosts: vi.fn(),
}));

vi.mock('./usePostList', () => ({
  usePostList: () => ({
    data: [],
    isLoading: false,
    isFetching: false,
    error: null,
    totalPage: 1,
    totalCount: 0,
    refetch: vi.fn(),
  }),
}));

vi.mock('./useDeletePost', () => ({
  useDeletePost: () => ({ mutate: vi.fn() }),
}));

vi.mock('./useRestorePost', () => ({
  useRestorePost: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock('./useUpdatePostVisibility', () => ({
  useUpdatePostVisibility: () => ({ mutate: vi.fn(), isPending: false }),
}));

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('usePostTableState 게시글 일괄 삭제 V2 응답 처리', () => {
  test('모든 게시글 삭제에 성공하면 성공 토스트를 띄우고 선택을 해제하며 모달을 닫는다', async () => {
    vi.mocked(bulkDeletePosts).mockResolvedValue({
      requestedCount: 2,
      succeededCount: 2,
      succeededPostIds: [1, 2],
      failedPosts: [],
    });

    const { result } = renderHook(
      () => usePostTableState({ searchParams: {}, currentPage: 1 }),
      { wrapper: createWrapper() }
    );

    act(() => {
      result.current.setSelectedIds([1, 2]);
      result.current.setIsDeleteModalOpen(true);
    });
    act(() => {
      result.current.handleConfirmBulkDelete('운영 정책 위반');
    });

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(
        '2개의 게시글이 삭제되었습니다.'
      );
    });
    expect(result.current.selectedIds).toEqual([]);
    expect(result.current.isDeleteModalOpen).toBe(false);
  });

  test('일부 게시글만 삭제되면 경고 토스트를 띄우고 실패한 게시글 ID만 선택에 남긴다', async () => {
    vi.mocked(bulkDeletePosts).mockResolvedValue({
      requestedCount: 3,
      succeededCount: 2,
      succeededPostIds: [1, 2],
      failedPosts: [{ postId: 3, reason: 'NOT_FOUND_POST' }],
    });

    const { result } = renderHook(
      () => usePostTableState({ searchParams: {}, currentPage: 1 }),
      { wrapper: createWrapper() }
    );

    act(() => {
      result.current.setSelectedIds([1, 2, 3]);
      result.current.setIsDeleteModalOpen(true);
    });
    act(() => {
      result.current.handleConfirmBulkDelete('운영 정책 위반');
    });

    await waitFor(() => {
      expect(toast.warning).toHaveBeenCalledWith(
        '2개 삭제 완료, 1개 실패했습니다.'
      );
    });
    expect(result.current.selectedIds).toEqual([3]);
    expect(result.current.isDeleteModalOpen).toBe(false);
  });

  test('모든 게시글 삭제에 실패하면 에러 토스트를 띄우고 모달과 선택을 유지한다', async () => {
    vi.mocked(bulkDeletePosts).mockResolvedValue({
      requestedCount: 2,
      succeededCount: 0,
      succeededPostIds: [],
      failedPosts: [
        { postId: 1, reason: 'NOT_FOUND_POST' },
        { postId: 2, reason: 'NOT_FOUND_POST' },
      ],
    });

    const { result } = renderHook(
      () => usePostTableState({ searchParams: {}, currentPage: 1 }),
      { wrapper: createWrapper() }
    );

    act(() => {
      result.current.setSelectedIds([1, 2]);
      result.current.setIsDeleteModalOpen(true);
    });
    act(() => {
      result.current.handleConfirmBulkDelete('운영 정책 위반');
    });

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        '선택한 게시글을 삭제하지 못했습니다.'
      );
    });
    expect(result.current.selectedIds).toEqual([1, 2]);
    expect(result.current.isDeleteModalOpen).toBe(true);
  });
});
