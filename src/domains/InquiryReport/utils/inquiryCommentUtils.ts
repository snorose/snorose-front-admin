import { ADMIN_ROLE_ID } from '@/shared/constants';
import type { InquiryComment } from '@/shared/types';

export function canManageComment(comment: InquiryComment) {
  return Boolean(comment.isWriter && comment.isVisible && !comment.isDeleted);
}

export function getCommentAuthorDisplay(comment: InquiryComment) {
  return comment.isWriterWithdrawn ? '탈퇴' : comment.userDisplay;
}

export function isCommentWrittenByAdmin(comment: InquiryComment) {
  return comment.userRoleId === ADMIN_ROLE_ID;
}

export function countAdminReplies(comments: InquiryComment[]): number {
  return comments.reduce((count, comment) => {
    if (!comment.isVisible) return count;
    const ownCount =
      !comment.isDeleted && isCommentWrittenByAdmin(comment) ? 1 : 0;
    return count + ownCount + countAdminReplies(comment.children);
  }, 0);
}

export function getCommentDisplayContent(comment: InquiryComment) {
  if (comment.isDeleted) return '삭제된 댓글입니다.';
  if (!comment.isVisible) return '숨김 처리된 댓글입니다.';
  return comment.content;
}

export function filterVisibleComments(
  comments: InquiryComment[]
): InquiryComment[] {
  return comments
    .filter((comment) => comment.isVisible)
    .map((comment) => ({
      ...comment,
      children: filterVisibleComments(comment.children),
    }));
}

export function countComments(comments: InquiryComment[]): number {
  return comments.reduce(
    (count, comment) => count + 1 + countComments(comment.children),
    0
  );
}

export function findComment(
  comments: InquiryComment[],
  commentId: number
): InquiryComment | null {
  for (const comment of comments) {
    if (comment.id === commentId) return comment;

    const childComment = findComment(comment.children, commentId);
    if (childComment) return childComment;
  }

  return null;
}
