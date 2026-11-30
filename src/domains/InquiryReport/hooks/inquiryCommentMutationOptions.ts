// 댓글 변경과 그에 따른 답변 상태 갱신을 같은 문의 안에서 순서대로 처리한다.
export const inquiryCommentMutationOptions = (postId: number) => ({
  mutationKey: ['inquiryCommentMutation', postId] as const,
  scope: { id: `inquiry-comment-${postId}` },
});
