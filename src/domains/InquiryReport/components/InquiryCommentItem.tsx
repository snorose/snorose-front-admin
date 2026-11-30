import { useId } from 'react';

import { MessageSquare, MoreVertical, Pencil, Trash2 } from 'lucide-react';

import { MemberInfoPopover, StatusBadge } from '@/shared/components';
import { Button, DropdownMenu, Textarea } from '@/shared/components/ui';
import type { InquiryComment } from '@/shared/types';
import { formatDateTimeToMinutes } from '@/shared/utils';

import { INQUIRY_COMMENT_MAX_LENGTH } from '@/domains/InquiryReport/constants/inquiryCommentValidation';
import { INQUIRY_AUXILIARY_BADGE_META } from '@/domains/InquiryReport/constants/inquiryReportLabels';
import {
  canManageComment,
  getCommentDisplayContent,
  isCommentWrittenByAdmin,
} from '@/domains/InquiryReport/utils/inquiryCommentUtils';

import WithdrawnUserBadge from './WithdrawnUserBadge';

interface InquiryCommentItemProps {
  disabled?: boolean;
  comment: InquiryComment;
  depth: number;
  editingCommentId: number | null;
  editingCommentValue: string;
  replyParentId: number | null;
  onEditStart: (comment: InquiryComment) => void;
  onEditCancel: () => void;
  onEditSubmit: (commentId: number) => void;
  onDelete: (commentId: number) => void;
  onReplyStart: (commentId: number) => void;
  onEditingValueChange: (value: string) => void;
}

export default function InquiryCommentItem({
  disabled = false,
  comment,
  depth,
  editingCommentId,
  editingCommentValue,
  replyParentId,
  onEditStart,
  onEditCancel,
  onEditSubmit,
  onDelete,
  onReplyStart,
  onEditingValueChange,
}: InquiryCommentItemProps) {
  const editingDescriptionId = useId();
  const isEditing = editingCommentId === comment.id;
  const isManageable = canManageComment(comment);
  const canReply = depth === 0 && comment.isVisible && !comment.isDeleted;
  const isReplying = replyParentId === comment.id;
  const isAdminComment = isCommentWrittenByAdmin(comment);
  const isEditingCommentValid =
    editingCommentValue.trim().length > 0 &&
    editingCommentValue.trim().length <= INQUIRY_COMMENT_MAX_LENGTH;

  return (
    <li className={depth > 0 ? 'ml-4 border-l-2 border-gray-100 pl-3' : ''}>
      <article
        className={`rounded-lg border px-3 py-2.5 transition ${
          isReplying
            ? 'border-slate-300 bg-slate-50 shadow-[inset_3px_0_0_#64748b]'
            : 'border-gray-200 bg-white'
        }`}
      >
        <div className='mb-1 flex flex-wrap items-center justify-between gap-2'>
          <div className='flex min-w-0 items-center gap-1.5'>
            {comment.isWriterWithdrawn ? (
              <WithdrawnUserBadge />
            ) : comment.encryptedUserId?.trim() ? (
              <MemberInfoPopover
                key={comment.encryptedUserId}
                encryptedUserId={comment.encryptedUserId}
                displayName={comment.userDisplay || '-'}
                className='text-sm font-semibold text-gray-800'
              />
            ) : (
              <span className='truncate text-sm font-semibold text-gray-800'>
                {comment.userDisplay || '-'}
              </span>
            )}
            {isAdminComment && (
              <StatusBadge
                tone={INQUIRY_AUXILIARY_BADGE_META.COMMENT_ADMIN.tone}
              >
                {INQUIRY_AUXILIARY_BADGE_META.COMMENT_ADMIN.label}
              </StatusBadge>
            )}
            {comment.isUpdated && !comment.isDeleted && (
              <StatusBadge tone={INQUIRY_AUXILIARY_BADGE_META.EDITED.tone}>
                {INQUIRY_AUXILIARY_BADGE_META.EDITED.label}
              </StatusBadge>
            )}
            {!comment.isVisible && (
              <StatusBadge
                tone={INQUIRY_AUXILIARY_BADGE_META.COMMENT_HIDDEN.tone}
              >
                {INQUIRY_AUXILIARY_BADGE_META.COMMENT_HIDDEN.label}
              </StatusBadge>
            )}
            {comment.isDeleted && (
              <StatusBadge
                tone={INQUIRY_AUXILIARY_BADGE_META.COMMENT_DELETED.tone}
              >
                {INQUIRY_AUXILIARY_BADGE_META.COMMENT_DELETED.label}
              </StatusBadge>
            )}
          </div>
          <div className='flex items-center gap-1'>
            <span className='text-sm text-gray-500'>
              {formatDateTimeToMinutes(comment.createdAt)}
            </span>
            {isManageable && (
              <DropdownMenu>
                <DropdownMenu.Trigger asChild>
                  <Button
                    disabled={disabled}
                    type='button'
                    variant='ghost'
                    size='icon-sm'
                    aria-label={`${comment.userDisplay} 댓글 메뉴 열기`}
                  >
                    <MoreVertical aria-hidden='true' />
                  </Button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Content align='end'>
                  <DropdownMenu.Item
                    disabled={disabled}
                    onClick={() => onEditStart(comment)}
                  >
                    <Pencil aria-hidden='true' className='h-4 w-4' />
                    수정
                  </DropdownMenu.Item>
                  <DropdownMenu.Separator />
                  <DropdownMenu.Item
                    disabled={disabled}
                    variant='destructive'
                    onClick={() => onDelete(comment.id)}
                  >
                    <Trash2 aria-hidden='true' className='h-4 w-4' />
                    삭제
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu>
            )}
          </div>
        </div>

        {isEditing ? (
          <div className='flex flex-col gap-2'>
            <Textarea
              disabled={disabled}
              aria-label='댓글 수정'
              aria-describedby={editingDescriptionId}
              value={editingCommentValue}
              onChange={(event) => onEditingValueChange(event.target.value)}
              maxLength={INQUIRY_COMMENT_MAX_LENGTH}
              className='min-h-20 resize-none'
            />
            <div className='flex items-center justify-between gap-2'>
              <span
                id={editingDescriptionId}
                className='text-[11px] text-gray-400'
              >
                {editingCommentValue.length}/{INQUIRY_COMMENT_MAX_LENGTH}
              </span>
              <div className='flex justify-end gap-2'>
                <Button
                  type='button'
                  size='sm'
                  variant='outline'
                  onClick={onEditCancel}
                >
                  취소
                </Button>
                <Button
                  type='button'
                  size='sm'
                  disabled={disabled || !isEditingCommentValid}
                  onClick={() => onEditSubmit(comment.id)}
                >
                  저장
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <p
            className={`text-sm leading-relaxed whitespace-pre-wrap ${
              comment.isVisible && !comment.isDeleted
                ? 'text-gray-700'
                : 'text-gray-400'
            }`}
          >
            {getCommentDisplayContent(comment)}
          </p>
        )}

        <div className='mt-2 flex items-center justify-end'>
          {canReply && (
            <Button
              disabled={disabled}
              type='button'
              variant='outline'
              size='xs'
              className={
                isReplying ? 'border-primary bg-primary/10' : undefined
              }
              aria-label={`${comment.userDisplay} 댓글에 대댓글 작성`}
              aria-pressed={isReplying}
              onClick={() => onReplyStart(comment.id)}
            >
              <MessageSquare aria-hidden='true' />
              {comment.children.length}
            </Button>
          )}
        </div>
      </article>

      {comment.children.length > 0 && (
        <ul className='mt-2 flex flex-col gap-2'>
          {comment.children.map((childComment) => (
            <InquiryCommentItem
              disabled={disabled}
              key={childComment.id}
              comment={childComment}
              depth={depth + 1}
              editingCommentId={editingCommentId}
              editingCommentValue={editingCommentValue}
              replyParentId={replyParentId}
              onEditStart={onEditStart}
              onEditCancel={onEditCancel}
              onEditSubmit={onEditSubmit}
              onDelete={onDelete}
              onReplyStart={onReplyStart}
              onEditingValueChange={onEditingValueChange}
            />
          ))}
        </ul>
      )}
    </li>
  );
}
