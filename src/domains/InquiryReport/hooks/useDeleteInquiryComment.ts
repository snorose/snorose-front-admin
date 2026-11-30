import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import {
  deleteInquiryCommentAPI,
  getAdminInquiryDetailAPI,
  updateAdminInquiryStatusAPI,
} from '@/apis/inquiries';

import { countAdminReplies } from '../utils/inquiryCommentUtils';
import { inquiryCommentMutationOptions } from './inquiryCommentMutationOptions';
import { inquiryCommentsQueryOptions } from './useInquiryComments';

export const useDeleteInquiryComment = (postId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    ...inquiryCommentMutationOptions(postId),
    mutationFn: async (commentId: number) => {
      return await deleteInquiryCommentAPI(postId, commentId);
    },
    onSuccess: async () => {
      try {
        await queryClient.cancelQueries({
          queryKey: ['inquiryComments', postId],
        });
        const [comments, detail] = await Promise.all([
          queryClient.fetchQuery({
            ...inquiryCommentsQueryOptions(postId),
            staleTime: 0,
          }),
          getAdminInquiryDetailAPI(postId),
        ]);
        if (
          detail.status === 'COMPLETED' &&
          countAdminReplies(comments.data) === 0
        ) {
          await updateAdminInquiryStatusAPI(postId, { status: 'PENDING' });
        }
      } catch {
        toast.error(
          '댓글은 삭제되었지만 답변 상태를 갱신하지 못했습니다. 다시 확인해 주세요.'
        );
      } finally {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: ['inquiryDetail', postId],
          }),
          queryClient.invalidateQueries({ queryKey: ['inquiries'] }),
        ]);
      }
    },
    onError: (error) => {
      const message =
        error instanceof Error
          ? error.message
          : '댓글 삭제에 실패했습니다. 다시 시도해주세요.';
      toast.error(message);
    },
  });
};
