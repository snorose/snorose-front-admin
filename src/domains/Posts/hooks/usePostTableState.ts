import { useEffect, useRef, useState } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { bulkDeletePosts } from '@/apis';

import type { PostSearchParams } from '../types/post';
import { deletePostComments } from '../utils/deletePostComments';
import { getRestoreWarnings } from '../utils/restoreResult';
import { useDeletePost } from './useDeletePost';
import { usePostList } from './usePostList';
import { useRestorePost } from './useRestorePost';
import { useUpdatePostVisibility } from './useUpdatePostVisibility';

interface UsePostTableStateProps {
  searchParams: PostSearchParams;
  refreshKey?: number;
  currentPage: number;
}

export function usePostTableState({
  searchParams,
  refreshKey,
  currentPage,
}: UsePostTableStateProps) {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isRestoreModalOpen, setIsRestoreModalOpen] = useState(false);
  const [visibilityModalType, setVisibilityModalType] = useState<
    'SHOW' | 'HIDE' | null
  >(null);

  useEffect(() => {
    setSelectedIds([]);
  }, [
    searchParams.encryptedUserId,
    searchParams.boardIds,
    searchParams.isNotice,
    searchParams.isVisible,
    searchParams.isKeywordExist,
    searchParams.keywordAuthor,
    searchParams.keywordPost,
    searchParams.postSearchScope,
    searchParams.startDate,
    searchParams.endDate,
    searchParams.sortTypes,
    searchParams.sortDirection,
    searchParams.adminCommonStatuses,
  ]);

  const {
    data: rawPosts,
    isLoading,
    isFetching,
    error,
    totalPage,
    totalCount,
    refetch,
  } = usePostList({
    page: currentPage,
    body: {
      encryptedUserId: searchParams.encryptedUserId,
      boardIds: searchParams.boardIds,
      isVisible: searchParams.isVisible,
      isKeywordExist: searchParams.isKeywordExist,
      startDate: searchParams.startDate || undefined,
      endDate: searchParams.endDate || undefined,
      adminCommonStatuses: searchParams.adminCommonStatuses,
      keywordAuthor: searchParams.keywordAuthor,
      keywordPost: searchParams.keywordPost,
      postSearchScope: searchParams.postSearchScope,
      sortTypes: searchParams.sortTypes,
      sortDirection: searchParams.sortDirection,
      isNotice: searchParams.isNotice,
    },
  });

  useEffect(() => {
    if (refreshKey) void refetch();
  }, [refreshKey, refetch]);

  const posts = rawPosts ?? [];

  const queryClient = useQueryClient();
  const { mutate: bulkDelete, isPending: isDeletePending } = useMutation({
    mutationFn: async ({
      ids,
      memo,
      deleteCommentsAlso,
    }: {
      ids: number[];
      memo: string;
      deleteCommentsAlso: boolean;
    }) => {
      if (deleteCommentsAlso) {
        for (const postId of ids) await deletePostComments(postId, memo);
      }
      return bulkDeletePosts(ids, memo);
    },
    onSettled: () => {
      for (const key of [
        'posts',
        'post',
        'comments',
        'postComments',
        'comment',
        'postStatusHistories',
        'commentStatusHistories',
      ]) {
        void queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
  });
  const { mutate: singleDelete } = useDeletePost();
  const { mutate: restorePost, isPending: isRestorePending } = useRestorePost();
  const { mutate: bulkVisibility, isPending: isVisibilityPending } =
    useUpdatePostVisibility();

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    setIsDeleteModalOpen(true);
  };

  const handleConfirmBulkDelete = (
    memo: string,
    deleteCommentsAlso = false
  ) => {
    if (selectedIds.length === 0 || !memo.trim() || isDeletePending) return;
    bulkDelete(
      { ids: selectedIds, memo, deleteCommentsAlso },
      {
        onSuccess: (res) => {
          if (res.succeededCount === 0) {
            toast.error('선택한 게시글을 삭제하지 못했습니다.');
            return;
          }

          if (res.failedPosts.length > 0) {
            toast.warning(
              `${res.succeededCount}개 삭제 완료, ${res.failedPosts.length}개 실패했습니다.`
            );
          } else {
            toast.success(`${res.succeededCount}개의 게시글이 삭제되었습니다.`);
          }

          const succeededIds = new Set(res.succeededPostIds);
          setSelectedIds((prev) => prev.filter((id) => !succeededIds.has(id)));
          setIsDeleteModalOpen(false);
        },
        onError: () => toast.error('게시글 일괄 삭제 중 오류가 발생했습니다.'),
      }
    );
  };

  // 목록 버튼을 누르면 모달만 엽니다.
  const handleBulkVisibility = (isVisible: boolean) => {
    if (selectedIds.length === 0) return;

    setVisibilityModalType(isVisible ? 'SHOW' : 'HIDE');
  };

  // 모달에서 확인하면 입력한 메모로 요청합니다.
  const handleConfirmBulkVisibility = (memo: string) => {
    if (visibilityModalType === null || selectedIds.length === 0) return;
    if (!memo.trim()) return;

    bulkVisibility(
      {
        postIds: selectedIds,
        isVisible: visibilityModalType === 'SHOW',
        memo,
      },
      {
        onSuccess: (result) => {
          if (result.succeededCount === 0) {
            toast.error('선택한 게시글의 공개 상태를 변경하지 못했습니다.');
            return;
          }

          if (result.failedPosts.length > 0) {
            toast.warning(
              `${result.succeededCount}개 변경 완료, ${result.failedPosts.length}개 실패했습니다.`
            );
          } else {
            toast.success(
              `${result.succeededCount}개의 공개 상태를 변경했습니다.`
            );
          }

          const succeededIds = new Set(result.succeededPostIds);
          setSelectedIds((prev) => prev.filter((id) => !succeededIds.has(id)));
          setVisibilityModalType(null);
        },
        onError: () => toast.error('공개 상태 변경에 실패했습니다.'),
      }
    );
  };

  const handleBulkRestore = () => {
    if (selectedIds.length === 0) return;
    setIsRestoreModalOpen(true);
  };

  const handleConfirmBulkRestore = (memo: string) => {
    if (selectedIds.length === 0 || !memo.trim() || isRestorePending) return;
    restorePost(
      { postIds: selectedIds, memo },
      {
        onSuccess: ({ restored, restoredIds, failedIds }) => {
          setIsRestoreModalOpen(false);
          toast.success('게시글이 복구되었습니다.');
          const attachmentFailed = restored.some((result) =>
            getRestoreWarnings(result).includes('첨부파일 복구에 실패했습니다.')
          );
          if (attachmentFailed) toast.error('첨부파일 복구에 실패했습니다.');
          const failedCommentCount = restored.reduce(
            (count, result) => count + result.failedComments.length,
            0
          );
          if (failedCommentCount > 0)
            toast.error(`${failedCommentCount}개의 댓글 복구에 실패했습니다.`);
          if (failedIds.length > 0) toast.error('게시글 복구에 실패했습니다.');

          const restoredIdSet = new Set(restoredIds);
          setSelectedIds((prev) => prev.filter((id) => !restoredIdSet.has(id)));
        },
        onError: () => toast.error('게시글 복구에 실패했습니다.'),
      }
    );
  };

  const handleSingleDelete = (postId: number) => {
    if (!window.confirm('이 게시글을 삭제하시겠습니까?')) return;

    singleDelete(
      { postId, memo: '' },
      {
        onSuccess: () => {
          toast.success('게시글이 삭제되었습니다.');
          setSelectedIds((prev) => prev.filter((id) => id !== postId));
        },
        onError: () => toast.error('게시글 삭제 중 오류가 발생했습니다.'),
      }
    );
  };

  const allPostIds = posts.map((p) => p.postId);
  const isAllSelected =
    allPostIds.length > 0 && allPostIds.every((id) => selectedIds.includes(id));
  const isSomeSelected =
    allPostIds.some((id) => selectedIds.includes(id)) && !isAllSelected;

  const selectAllRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (selectAllRef.current)
      selectAllRef.current.indeterminate = isSomeSelected;
  }, [isSomeSelected]);

  const handleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds((prev) => prev.filter((id) => !allPostIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...allPostIds])));
    }
  };

  return {
    posts,
    isLoading,
    isFetching,
    error,
    selectedIds,
    setSelectedIds,
    isAllSelected,
    isSomeSelected,
    selectAllRef,
    handleSelectAll,
    handleBulkDelete,
    handleConfirmBulkDelete,
    isDeleteModalOpen,
    setIsDeleteModalOpen,
    handleBulkVisibility,
    visibilityModalType,
    setVisibilityModalType,
    handleConfirmBulkVisibility,
    handleBulkRestore,
    handleConfirmBulkRestore,
    isRestoreModalOpen,
    setIsRestoreModalOpen,
    handleSingleDelete,
    isDeletePending,
    isRestorePending,
    isVisibilityPending: isVisibilityPending || isRestorePending,
    totalPage,
    totalCount,
  };
}
