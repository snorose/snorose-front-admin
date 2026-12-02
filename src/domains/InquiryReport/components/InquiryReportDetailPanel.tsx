import { type FormEvent, useEffect, useId, useState } from 'react';

import { X } from 'lucide-react';

import {
  MemberInfoPopover,
  OriginalPostButton,
  StatusBadge,
} from '@/shared/components';
import { Button, Textarea } from '@/shared/components/ui';
import type { InquiryComment, InquiryStatus } from '@/shared/types';
import { formatDateTimeToMinutes } from '@/shared/utils';

import { INQUIRY_COMMENT_MAX_LENGTH } from '@/domains/InquiryReport/constants/inquiryCommentValidation';
import {
  INQUIRY_AUXILIARY_BADGE_META,
  INQUIRY_REPORT_CAUSE_LABELS,
} from '@/domains/InquiryReport/constants/inquiryReportLabels';
import {
  useCreateInquiryComment,
  useDeleteInquiryComment,
  useInquiryComments,
  useInquiryDetail,
  useUpdateInquiryComment,
} from '@/domains/InquiryReport/hooks';
import { isWithdrawnInquiryAuthor } from '@/domains/InquiryReport/utils/inquiryAuthorUtils';

import {
  canManageComment,
  countComments,
  filterVisibleComments,
  findComment,
  getCommentAuthorDisplay,
} from '../utils/inquiryCommentUtils';
import {
  buildOriginalInquiryPostUrl,
  buildReportTargetUrl,
} from '../utils/inquiryReportUrls';
import {
  InquiryGroupBadge,
  InquirySubGroupBadge,
} from './InquiryClassificationBadge';
import InquiryCommentItem from './InquiryCommentItem';
import InquiryReportAttachmentItem from './InquiryReportAttachmentItem';
import InquiryStatusSelect from './InquiryStatusSelect';
import WithdrawnUserBadge from './WithdrawnUserBadge';

interface InquiryReportDetailPanelProps {
  postId: number;
  onClose: () => void;
  onStatusChange: (
    inquiryId: number,
    status: InquiryStatus
  ) => void | Promise<void>;
}

export default function InquiryReportDetailPanel({
  postId,
  onClose,
  onStatusChange,
}: InquiryReportDetailPanelProps) {
  const commentDescriptionId = useId();
  const [commentInput, setCommentInput] = useState('');
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editingCommentValue, setEditingCommentValue] = useState('');
  const [replyParentId, setReplyParentId] = useState<number | null>(null);

  const { data: detailData, isLoading: isDetailLoading } =
    useInquiryDetail(postId);
  const {
    data: commentsData,
    isLoading: isCommentsLoading,
    isError: isCommentsError,
    refetch: refetchComments,
  } = useInquiryComments(postId);
  const createComment = useCreateInquiryComment(postId);
  const updateComment = useUpdateInquiryComment(postId);
  const deleteComment = useDeleteInquiryComment(postId);
  const isCommentPending =
    createComment.isPending ||
    updateComment.isPending ||
    deleteComment.isPending;

  const detail = detailData;
  const comments = commentsData?.data ?? [];
  const visibleComments = filterVisibleComments(comments);

  useEffect(() => {
    setCommentInput('');
    setEditingCommentId(null);
    setEditingCommentValue('');
    setReplyParentId(null);
  }, [postId]);

  if (isDetailLoading) {
    return (
      <div className='flex h-40 w-full items-center justify-center overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-sm'>
        <p className='text-sm text-gray-400'>
          문의 및 신고 상세를 불러오는 중입니다...
        </p>
      </div>
    );
  }

  if (!detail) {
    return (
      <div className='flex h-40 w-full items-center justify-center overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-sm'>
        <p className='text-sm text-gray-400'>해당 항목을 찾을 수 없습니다.</p>
      </div>
    );
  }

  const currentStatus = detail.status;
  const commentCount = countComments(visibleComments);
  const replyParentComment = replyParentId
    ? findComment(visibleComments, replyParentId)
    : null;
  const reportTargetUrl = buildReportTargetUrl(detail);
  const originalPostUrl = buildOriginalInquiryPostUrl(detail);
  const isWriterWithdrawn = isWithdrawnInquiryAuthor(detail);
  const isCommentInputValid =
    commentInput.trim().length > 0 &&
    commentInput.trim().length <= INQUIRY_COMMENT_MAX_LENGTH;

  const handleCommentSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isCommentPending) return;

    const trimmedComment = commentInput.trim();
    if (!trimmedComment) return;
    if (trimmedComment.length > INQUIRY_COMMENT_MAX_LENGTH) return;

    createComment.mutate(
      {
        parentId: replyParentId,
        content: trimmedComment,
      },
      {
        onSuccess: () => {
          setCommentInput('');
          setReplyParentId(null);
        },
      }
    );
  };

  const handleReplyStart = (commentId: number) => {
    if (isCommentPending) return;
    setReplyParentId((prev) => (prev === commentId ? null : commentId));
  };

  const handleReplyCancel = () => {
    setReplyParentId(null);
  };

  const handleCommentEditStart = (comment: InquiryComment) => {
    if (isCommentPending || !canManageComment(comment)) return;

    setEditingCommentId(comment.id);
    setEditingCommentValue(comment.content);
  };

  const handleCommentEditCancel = () => {
    setEditingCommentId(null);
    setEditingCommentValue('');
  };

  const handleCommentEditSubmit = (commentId: number) => {
    if (isCommentPending) return;
    const editingComment = findComment(comments, commentId);
    if (!editingComment || !canManageComment(editingComment)) return;

    const trimmedComment = editingCommentValue.trim();
    if (!trimmedComment) return;
    if (trimmedComment.length > INQUIRY_COMMENT_MAX_LENGTH) return;

    updateComment.mutate(
      {
        commentId,
        content: trimmedComment,
      },
      {
        onSuccess: handleCommentEditCancel,
      }
    );
  };

  const handleCommentDelete = (commentId: number) => {
    if (isCommentPending) return;
    const targetComment = findComment(comments, commentId);
    if (!targetComment || !canManageComment(targetComment)) return;

    deleteComment.mutate(commentId, {
      onSuccess: handleCommentEditCancel,
    });
  };

  return (
    <div className='max-h-[calc(100vh-180px)] overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-sm'>
      {/* 헤더 */}
      <div className='grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-gray-100 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]'>
        <div className='flex min-w-0 items-center gap-2'>
          <p
            className='truncate text-sm font-semibold text-gray-900'
            title={detail.title}
          >
            {detail.title}
          </p>
          {detail.isEdited && (
            <StatusBadge tone={INQUIRY_AUXILIARY_BADGE_META.EDITED.tone}>
              {INQUIRY_AUXILIARY_BADGE_META.EDITED.label}
            </StatusBadge>
          )}
        </div>
        <div className='col-span-2 row-start-2 flex min-w-0 flex-wrap items-center gap-2 sm:col-span-1 sm:col-start-2 sm:row-start-1'>
          <InquiryStatusSelect
            disabled={isCommentPending}
            inquiryId={detail.inquiryId}
            status={currentStatus}
            title={detail.title}
            onStatusChange={onStatusChange}
          />
          <OriginalPostButton
            href={originalPostUrl}
            label={detail.group === 'REPORT' ? '신고 원문' : '문의 원문'}
            isUserSnorose
          />
          <OriginalPostButton
            href={reportTargetUrl}
            label='신고 대상 (어드민)'
            isUserSnorose={false}
          />
        </div>
        <Button
          type='button'
          variant='ghost'
          size='icon-sm'
          className='col-start-2 row-start-1 sm:col-start-3'
          onClick={onClose}
          aria-label='문의·신고 상세 닫기'
        >
          <X aria-hidden='true' />
        </Button>
      </div>

      {/* 메타 정보 */}
      <div className='grid grid-cols-1 gap-x-8 gap-y-2 border-b border-gray-100 px-4 py-3 text-sm sm:grid-cols-2'>
        <div className='flex min-w-0 flex-col gap-2'>
          <div className='grid min-h-6 min-w-0 grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-3'>
            <span className='text-muted-foreground shrink-0'>유형</span>
            <span className='flex min-w-0 items-center'>
              <InquiryGroupBadge group={detail.group} />
            </span>
          </div>

          <div className='grid min-h-6 min-w-0 grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-3'>
            <span className='text-muted-foreground shrink-0'>카테고리</span>
            <span className='flex min-w-0 items-center'>
              <InquirySubGroupBadge subGroup={detail.subGroup} />
            </span>
          </div>
          {detail.group === 'REPORT' && (
            <>
              {detail.reportCause && (
                <div className='grid min-h-6 min-w-0 grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-3'>
                  <span className='text-muted-foreground shrink-0'>
                    신고 사유
                  </span>
                  <span className='min-w-0 break-words text-gray-800'>
                    {INQUIRY_REPORT_CAUSE_LABELS[detail.reportCause] ??
                      detail.reportCause}
                  </span>
                </div>
              )}

              {detail.target && (
                <div className='grid min-h-6 min-w-0 grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-3'>
                  <span className='text-muted-foreground shrink-0'>
                    신고 대상
                  </span>
                  <span className='min-w-0 break-words text-gray-800'>
                    {detail.target}
                  </span>
                </div>
              )}
            </>
          )}
        </div>

        <div className='flex min-w-0 flex-col gap-2'>
          <div className='grid min-h-6 min-w-0 grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-3'>
            <span className='text-muted-foreground shrink-0 whitespace-nowrap'>
              작성자 아이디
            </span>
            <span className='flex min-w-0 items-center text-gray-800'>
              {isWriterWithdrawn ? (
                <WithdrawnUserBadge />
              ) : detail.encryptedUserId?.trim() ? (
                <MemberInfoPopover
                  key={detail.encryptedUserId}
                  className='w-full'
                  displayName={detail.userLoginId || '-'}
                  encryptedUserId={detail.encryptedUserId}
                />
              ) : (
                <span>{detail.userLoginId || '-'}</span>
              )}
            </span>
          </div>

          <div className='grid min-h-6 min-w-0 grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-3'>
            <span className='text-muted-foreground shrink-0'>작성일</span>
            <span className='min-w-0 text-sm break-words text-gray-800'>
              {formatDateTimeToMinutes(detail.createdAt)}
            </span>
          </div>

          {detail.updatedAt && (
            <div className='grid min-h-6 min-w-0 grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-3'>
              <span className='text-muted-foreground shrink-0'>수정일</span>
              <span className='min-w-0 text-sm break-words text-gray-800'>
                {formatDateTimeToMinutes(detail.updatedAt)}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 내용 */}
      <div className='flex flex-col gap-3 border-b border-gray-100 px-4 py-5'>
        <p className='text-foreground text-sm font-semibold'>내용</p>
        <div className='text-foreground text-sm leading-7 break-words whitespace-pre-wrap'>
          {detail.content}
        </div>
      </div>

      {/* 첨부파일 */}
      {detail.attachments.length > 0 && (
        <div className='flex flex-col gap-3 border-b border-gray-100 px-4 py-4'>
          <p className='text-foreground text-sm font-semibold'>첨부파일</p>
          <ul className='flex flex-col gap-2'>
            {detail.attachments.map((attachment) => (
              <InquiryReportAttachmentItem
                key={attachment.id}
                attachment={attachment}
              />
            ))}
          </ul>
        </div>
      )}

      {/* 댓글 */}
      <div className='flex flex-col gap-3 border-b border-gray-100 px-4 py-3'>
        <div className='flex items-center gap-1.5'>
          <p className='text-foreground text-sm font-semibold'>댓글</p>
          <span className='text-muted-foreground text-xs'>
            {isCommentsError ? '조회 실패' : `(${commentCount}건)`}
          </span>
        </div>

        {isCommentsLoading ? (
          <div className='rounded-lg border border-dashed border-gray-200 bg-gray-50 px-3 py-4 text-center text-sm text-gray-400'>
            댓글을 불러오는 중입니다...
          </div>
        ) : isCommentsError ? (
          <div
            role='alert'
            className='flex items-center justify-between gap-2 rounded-lg border border-gray-200 px-3 py-4 text-sm text-gray-600'
          >
            댓글을 불러오지 못했습니다.
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => void refetchComments()}
            >
              다시 시도
            </Button>
          </div>
        ) : visibleComments.length > 0 ? (
          <ul className='flex flex-col gap-2'>
            {visibleComments.map((comment) => (
              <InquiryCommentItem
                key={comment.id}
                comment={comment}
                depth={0}
                disabled={isCommentPending}
                editingCommentId={editingCommentId}
                editingCommentValue={editingCommentValue}
                replyParentId={replyParentId}
                onEditStart={handleCommentEditStart}
                onEditCancel={handleCommentEditCancel}
                onEditSubmit={handleCommentEditSubmit}
                onDelete={handleCommentDelete}
                onReplyStart={handleReplyStart}
                onEditingValueChange={setEditingCommentValue}
              />
            ))}
          </ul>
        ) : (
          <div className='rounded-lg border border-dashed border-gray-200 bg-gray-50 px-3 py-4 text-center text-sm text-gray-400'>
            등록된 댓글이 없습니다.
          </div>
        )}

        <form
          className='bg-muted/50 flex flex-col gap-2 rounded-lg p-3'
          onSubmit={handleCommentSubmit}
        >
          {replyParentComment && (
            <div className='flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600'>
              <span className='min-w-0 truncate'>
                {getCommentAuthorDisplay(replyParentComment)} 댓글에 대댓글 작성
              </span>
              <Button
                type='button'
                variant='link'
                size='xs'
                onClick={handleReplyCancel}
              >
                취소
              </Button>
            </div>
          )}
          <Textarea
            disabled={isCommentPending}
            aria-label={replyParentComment ? '대댓글 작성' : '댓글 작성'}
            aria-describedby={commentDescriptionId}
            value={commentInput}
            onChange={(event) => setCommentInput(event.target.value)}
            maxLength={INQUIRY_COMMENT_MAX_LENGTH}
            placeholder={
              replyParentComment ? '대댓글을 입력하세요.' : '댓글을 입력하세요.'
            }
            className='min-h-24 resize-none'
          />
          <div className='flex items-center justify-between gap-2'>
            <span
              id={commentDescriptionId}
              className='text-[11px] text-gray-400'
            >
              {commentInput.length}/{INQUIRY_COMMENT_MAX_LENGTH}
            </span>
            <Button
              type='submit'
              size='sm'
              disabled={!isCommentInputValid || isCommentPending}
            >
              {replyParentComment ? '대댓글 등록' : '댓글 등록'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
