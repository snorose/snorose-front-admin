import { useState } from 'react';
import { Link } from 'react-router-dom';

import { BookOpen, ChevronRight, ExternalLink } from 'lucide-react';

import { ModalMemberNickname, StatusBadge } from '@/shared/components';
import { Dialog } from '@/shared/components/ui';

import {
  DETAIL_SHORTCUTS,
  type DetailShortcut,
} from '@/domains/MemberInfo/constants';

import DownloadedExamReviewTab from './DownloadedExamReviewTab';
import { SectionCard } from './MemberDetailCard';

const SHORTCUT_CLASS_NAME =
  'border-border flex min-h-12 w-full min-w-0 items-center gap-3 rounded-md border px-3 py-2.5 text-left text-sm transition-colors';

export default function MemberActivitySection({
  nickname,
  encryptedUserId,
  studentNumber,
}: {
  nickname: string;
  encryptedUserId?: string;
  studentNumber?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <SectionCard
      icon={BookOpen}
      className='border-0 p-0'
      title='회원 활동 내역'
    >
      <ul className='grid gap-2'>
        {DETAIL_SHORTCUTS.map((shortcut) => (
          <li key={shortcut.title} className='min-w-0'>
            <ActivityShortcut
              shortcut={shortcut}
              nickname={nickname}
              onClick={
                shortcut.title === '다운로드 받은 시험후기' && encryptedUserId
                  ? () => setOpen(true)
                  : undefined
              }
            />
          </li>
        ))}
      </ul>
      <Dialog open={open} onOpenChange={setOpen}>
        <Dialog.Content className='max-h-[calc(100dvh-4rem)] overflow-y-auto sm:max-w-4xl'>
          <Dialog.Header>
            <Dialog.Title>다운로드 받은 시험후기</Dialog.Title>
            <Dialog.Description>
              <ModalMemberNickname
                nickname={nickname}
                studentNumber={studentNumber}
              />
              님이 다운로드한 시험후기 내역입니다.
            </Dialog.Description>
          </Dialog.Header>
          {open && encryptedUserId && (
            <DownloadedExamReviewTab
              key={encryptedUserId}
              encryptedUserId={encryptedUserId}
            />
          )}
        </Dialog.Content>
      </Dialog>
    </SectionCard>
  );
}

function ActivityShortcut({
  shortcut,
  nickname,
  onClick,
}: {
  onClick?: () => void;
  shortcut: DetailShortcut;
  nickname: string;
}) {
  const href = nickname.trim()
    ? shortcut.getHref?.(nickname.trim())
    : undefined;
  const content = (
    <>
      <shortcut.icon className='size-4 shrink-0' aria-hidden='true' />
      <span className='min-w-0 flex-1 font-medium wrap-break-word'>
        {shortcut.title}
      </span>
    </>
  );

  if (onClick) {
    return (
      <button
        type='button'
        onClick={onClick}
        className={`${SHORTCUT_CLASS_NAME} text-foreground hover:bg-muted focus-visible:ring-ring/50 focus-visible:ring-[3px] focus-visible:outline-none`}
      >
        {content}
        <ChevronRight
          className='text-muted-foreground size-4 shrink-0'
          aria-hidden='true'
        />
      </button>
    );
  }

  if (href) {
    return (
      <Link
        to={href}
        target='_blank'
        rel='noopener noreferrer'
        title={shortcut.description}
        className={`${SHORTCUT_CLASS_NAME} text-foreground hover:bg-muted focus-visible:ring-ring/50 focus-visible:ring-[3px] focus-visible:outline-none`}
      >
        {content}
        <ExternalLink
          className='text-muted-foreground size-4 shrink-0'
          aria-hidden='true'
        />
      </Link>
    );
  }

  return (
    <button
      type='button'
      disabled
      className={`${SHORTCUT_CLASS_NAME} bg-muted/30 text-muted-foreground cursor-not-allowed`}
    >
      {content}
      <StatusBadge tone='neutral'>준비 중</StatusBadge>
    </button>
  );
}
