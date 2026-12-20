import { Link } from 'react-router-dom';

import {
  Bookmark,
  Eye,
  Heart,
  MoreHorizontalIcon,
  Pencil,
  Pin,
} from 'lucide-react';

import { MemberInfoPopover, StatusBadge } from '@/shared/components';
import { Button, DropdownMenu, Table } from '@/shared/components/ui';
import { formatDateTimeToMinutes } from '@/shared/utils';

import {
  noticeContentToText,
  toNoticeLocalDateTime,
} from '@/domains/Notices/utils';

import { getNoticeAuthorId } from '@/apis/notices';

import {
  NOTICE_ROW_TONES,
  NOTICE_STATUS_LABELS,
  NOTICE_STATUS_TONES,
} from '../constants';
import type { Notice } from '../types';

interface NoticeTableRowProps {
  notice: Notice;
  canEdit: boolean;
  onViewNotices: () => void;
}

export default function NoticeTableRow({
  notice,
  canEdit,
  onViewNotices,
}: NoticeTableRowProps) {
  const isNew = notice.status === 'published' && notice.isNew;
  const updatedAtLabel = formatDateTimeToMinutes(
    Number.isFinite(Date.parse(notice.updatedAt))
      ? toNoticeLocalDateTime(notice.updatedAt)
      : undefined
  );
  return (
    <Table.Row
      className={
        isNew
          ? 'bg-blue-50/50'
          : notice.status === 'published' && notice.pinned
            ? 'bg-violet-50/30'
            : NOTICE_ROW_TONES[notice.status]
      }
    >
      <Table.Cell
        variant='numeric-id'
        className='px-1.5'
        title={String(notice.id)}
      >
        {notice.id}
      </Table.Cell>
      <Table.Cell className='px-1.5 text-center' title={notice.board}>
        <StatusBadge tone='outline'>
          <span className='truncate'>{notice.board}</span>
        </StatusBadge>
      </Table.Cell>
      <Table.Cell className='px-1.5 text-center'>
        {isNew ? (
          <StatusBadge tone='danger'>NEW</StatusBadge>
        ) : notice.status === 'published' && notice.pinned ? (
          <StatusBadge tone='accent'>
            <Pin className='size-3' aria-hidden='true' />
            고정됨
          </StatusBadge>
        ) : (
          <StatusBadge tone='neutral'>일반</StatusBadge>
        )}
      </Table.Cell>
      <Table.Cell className='px-1.5 py-2'>
        <p
          className='text-foreground truncate font-medium'
          title={notice.title}
        >
          {notice.title}
        </p>
        <p
          className='text-table-metadata mt-1 truncate'
          title={noticeContentToText(notice.content)}
        >
          {noticeContentToText(notice.content) || '작성된 본문이 없습니다.'}
        </p>
      </Table.Cell>
      <Table.Cell className='relative px-1.5 font-bold text-gray-900'>
        {notice.author ? (
          <MemberInfoPopover
            key={`${notice.authorId}:${notice.author}`}
            encryptedUserId={notice.authorId}
            displayName={notice.author}
            showSanctionAction={false}
            resolveMemberId={() => getNoticeAuthorId(notice.author)}
            onViewNotices={onViewNotices}
          />
        ) : (
          <span>정보 없음</span>
        )}
      </Table.Cell>
      <Table.Cell className='px-1.5 py-1.5 text-center'>
        <div className='mx-auto grid w-fit max-w-full gap-0.5 font-mono text-[11px] text-gray-500'>
          <span
            className='flex min-w-0 items-center gap-0.5'
            title={`조회수 ${notice.views.toLocaleString()}`}
            aria-label={`조회수 ${notice.views}`}
          >
            <Eye
              className='size-3.5 shrink-0 text-gray-400'
              aria-hidden='true'
            />
            <span className='truncate'>{notice.views.toLocaleString()}</span>
          </span>
          <span
            className='flex min-w-0 items-center gap-0.5'
            title={`공감수 ${notice.likes.toLocaleString()}`}
            aria-label={`공감수 ${notice.likes}`}
          >
            <Heart
              className='size-3.5 shrink-0 fill-rose-50 text-rose-400'
              aria-hidden='true'
            />
            <span className='truncate'>{notice.likes.toLocaleString()}</span>
          </span>
          <span
            className='flex min-w-0 items-center gap-0.5'
            title={`스크랩수 ${notice.scraps.toLocaleString()}`}
            aria-label={`스크랩수 ${notice.scraps}`}
          >
            <Bookmark
              className='size-3.5 shrink-0 fill-amber-50 text-amber-400'
              aria-hidden='true'
            />
            <span className='truncate'>{notice.scraps.toLocaleString()}</span>
          </span>
        </div>
      </Table.Cell>
      <Table.Cell className='px-1.5 text-center'>
        {notice.status === 'private' ? (
          <span className='rounded-full bg-gray-100 px-2 py-1 text-xs font-medium text-red-600'>
            비공개
          </span>
        ) : (
          <StatusBadge tone={NOTICE_STATUS_TONES[notice.status]}>
            {NOTICE_STATUS_LABELS[notice.status]}
          </StatusBadge>
        )}
      </Table.Cell>
      <Table.Cell variant='date-time' className='px-1.5'>
        <time dateTime={notice.updatedAt}>{updatedAtLabel}</time>
      </Table.Cell>
      <Table.Cell className='px-1.5 text-center'>
        <DropdownMenu>
          <DropdownMenu.Trigger asChild>
            <Button
              variant='ghost'
              size='icon-sm'
              disabled={!canEdit}
              aria-label={`${notice.title} 더보기`}
            >
              <MoreHorizontalIcon aria-hidden='true' />
            </Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Content align='end'>
            <DropdownMenu.Item asChild>
              <Link to={`/notices/general/${notice.id}/edit`}>
                <Pencil aria-hidden='true' />
                수정
              </Link>
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu>
      </Table.Cell>
    </Table.Row>
  );
}
