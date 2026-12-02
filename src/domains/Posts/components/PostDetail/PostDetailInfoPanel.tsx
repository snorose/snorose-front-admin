import DOMPurify from 'dompurify';
import { AlertTriangle, Bookmark, Heart, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';

import { MemberInfoPopover, StatusBadge } from '@/shared/components';
import { Switch } from '@/shared/components/ui';
import { formatDateTimeToMinutes } from '@/shared/utils';
import { getPostStatusBadges } from '@/shared/utils';

import { useUpdatePostNotice } from '../../hooks/useUpdatePostNotice';
import type { AdminGetPostResponse } from '../../types/post';

interface PostDetailInfoPanelProps {
  post: AdminGetPostResponse;
}

export default function PostDetailInfoPanel({
  post,
}: PostDetailInfoPanelProps) {
  const { mutate: updateNotice, isPending } = useUpdatePostNotice();
  const isDeleted = post.adminCommonStatuses.some(
    (status) => status === 'ADMIN_DELETED' || status === 'USER_DELETED'
  );

  const handleNoticeToggle = (checked: boolean) => {
    const confirmMessage = checked
      ? '이 게시글을 공지로 전환하시겠습니까?'
      : '이 게시글의 공지 설정을 해제하시겠습니까?';

    if (!window.confirm(confirmMessage)) return;

    updateNotice(
      {
        postIds: [post.postId],
        isNotice: checked,
      },
      {
        onSuccess: (result) => {
          if (result.succeededCount === 0) {
            toast.error('공지 상태를 변경하지 못했습니다.');
            return;
          }

          toast.success(
            checked
              ? '해당 게시글이 공지로 등록되었습니다.'
              : '해당 게시글의 공지 등록이 해제되었습니다.'
          );
        },
        onError: () => {
          toast.error('공지 상태 변경 중 오류가 발생했습니다.');
        },
      }
    );
  };

  return (
    <div className='relative flex flex-col gap-6 rounded-lg border border-gray-200 bg-white p-6 shadow-sm'>
      {/* 1. 패널 타이틀 */}
      <h2 className='text-lg font-bold text-gray-900'>게시글 상세 정보</h2>

      {/* 2. 기획안 일치 그리드 메타 데이터 */}
      <div className='grid grid-cols-2 gap-x-8 gap-y-4 border-b border-gray-100 pb-5 text-[13px]'>
        {/* 좌측 열 */}
        <div className='flex flex-col gap-4'>
          <div className='flex flex-col gap-1'>
            <span className='font-medium text-gray-700'>게시일자</span>
            <div className='flex flex-col text-xs leading-tight text-gray-600'>
              <span>{formatDateTimeToMinutes(post.createdAt)}</span>
            </div>
          </div>

          <div className='flex flex-col gap-1'>
            <span className='font-medium text-gray-700'>카테고리</span>
            <div>
              {post.category ? (
                <StatusBadge tone='outline'>{post.category}</StatusBadge>
              ) : (
                <span className='font-mono text-gray-300'>-</span>
              )}
            </div>
          </div>

          <div className='flex flex-col gap-1'>
            <span className='font-medium text-gray-700'>게시글 상태</span>
            <div className='flex flex-wrap items-center gap-1.5'>
              {getPostStatusBadges(post).map((badge, idx) => (
                <StatusBadge key={idx} tone={badge.tone}>
                  {badge.label}
                </StatusBadge>
              ))}
              {post.isNotice && <StatusBadge tone='info'>공지</StatusBadge>}
            </div>
          </div>
        </div>

        {/* 우측 열 */}
        <div className='flex flex-col gap-4'>
          <div className='flex flex-col gap-1'>
            <span className='font-medium text-gray-700'>게시판</span>
            <div>
              <StatusBadge tone='outline'>{post.boardName}</StatusBadge>
            </div>
          </div>

          <div className='relative flex flex-col gap-1'>
            <span className='font-medium text-gray-700'>작성자</span>
            <div>
              <MemberInfoPopover
                key={post.encryptedUserId}
                encryptedUserId={post.encryptedUserId}
                displayName={post.nickName ?? '정보 없음'}
              />

              <span className='ml-1 text-xs text-gray-400'>
                (
                {post.encryptedUserId
                  ? post.encryptedUserId.substring(0, 8) + '...'
                  : '정보 없음'}
                )
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. 제목 & 내용 */}
      <div className='flex flex-col gap-4 border-b border-gray-100 pb-5'>
        <div className='flex flex-col gap-1'>
          <span className='text-xs font-semibold tracking-wider text-gray-700 uppercase'>
            제목
          </span>
          <h1 className='text-lg font-bold text-gray-900'>{post.title}</h1>
        </div>

        <div className='flex flex-col gap-1'>
          <span className='text-xs font-semibold tracking-wider text-gray-700 uppercase'>
            내용
          </span>
          <div className='text-sm leading-relaxed whitespace-pre-wrap text-gray-800 select-text'>
            {post.content ? (
              <div
                dangerouslySetInnerHTML={{
                  __html: DOMPurify.sanitize(post.content, {
                    ALLOWED_TAGS: [
                      'iframe',
                      'a',
                      'img',
                      'p',
                      'br',
                      'span',
                      'b',
                      'strong',
                      'i',
                      'u',
                    ],
                    ALLOWED_ATTR: ['src', 'href', 'sandbox', 'class', 'style'],
                  }),
                }}
                className='[&_a]:break-all [&_a]:text-blue-600 [&_a]:underline [&_img]:my-2 [&_img]:max-w-full [&_img]:rounded'
              />
            ) : (
              <span className='text-gray-400 italic'>내용이 없습니다.</span>
            )}
          </div>
        </div>
      </div>

      {/* 4. 통계 정보 (기획 이미지 형태) */}
      <div className='flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-gray-100 pb-5 text-[13px]'>
        <span className='flex items-center gap-1.5 font-medium text-gray-600'>
          <Heart className='h-4 w-4 shrink-0 fill-rose-50 text-rose-400' />
          공감수: <strong className='font-mono'>{post.likeCount ?? 0}</strong>
        </span>
        <span className='flex items-center gap-1.5 font-medium text-gray-600'>
          <MessageSquare className='h-4 w-4 shrink-0 text-blue-400' />
          댓글수:{' '}
          <strong className='font-mono'>{post.commentCount ?? 0}</strong>
        </span>
        <span className='flex items-center gap-1.5 font-medium text-gray-600'>
          <Bookmark className='h-4 w-4 shrink-0 fill-amber-50 text-amber-400' />
          스크랩수:{' '}
          <strong className='font-mono'>{post.scrapCount ?? 0}</strong>
        </span>
        <span
          className={`flex items-center gap-1.5 font-medium ${post.reportCount > 0 ? 'text-red-600' : 'text-gray-600'}`}
        >
          <AlertTriangle className='h-4 w-4 shrink-0' aria-hidden='true' />
          신고수: <strong className='font-mono'>{post.reportCount ?? 0}</strong>
        </span>
      </div>

      {/* 5. 공지 전환 토글 (기획 이미지 하단) */}
      <div className='flex items-center justify-between py-1'>
        <span className='text-sm font-semibold text-gray-700'>공지 전환</span>
        <Switch
          checked={post.isNotice}
          onCheckedChange={handleNoticeToggle}
          disabled={isPending || isDeleted}
          id='post-detail-notice-switch'
        />
      </div>
    </div>
  );
}
