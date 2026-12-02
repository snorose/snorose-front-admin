import { useEffect, useRef, useState } from 'react';

import {
  BookOpen,
  ChevronDown,
  Copy,
  ExternalLink,
  FileText,
  Loader2,
  MessageSquare,
  ShieldAlert,
  UserRound,
} from 'lucide-react';
import { toast } from 'sonner';

import { DropdownMenu } from '@/shared/components/ui';
import { PATHS } from '@/shared/constants';
import { cn } from '@/shared/lib';
import type { MemberInfo } from '@/shared/types';

import { getUserDetailAPI } from '@/apis';

import MemberInfoModal from './MemberInfoModal';
import SanctionModal from './SanctionModal';

interface MemberInfoPopoverProps {
  encryptedUserId: string;
  displayName: string;
  className?: string;
  showSanctionAction?: boolean;
  onViewNotices?: () => void;
  resolveMemberId?: () => Promise<string>;
}

export function MemberInfoPopover({
  encryptedUserId,
  displayName,
  className,
  showSanctionAction = true,
  onViewNotices,
  resolveMemberId,
}: MemberInfoPopoverProps) {
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [memberInfo, setMemberInfo] = useState<MemberInfo | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);
  const [isSanctionModalOpen, setIsSanctionModalOpen] = useState(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const hasMemberIdentity = Boolean(encryptedUserId);
  const canViewMemberInfo = hasMemberIdentity || Boolean(resolveMemberId);
  const canSanction = hasMemberIdentity && showSanctionAction;

  const fetchMemberInfo = async (): Promise<MemberInfo | null> => {
    if (!canViewMemberInfo) return null;
    if (memberInfo) return memberInfo;
    if (isFetching) return null;
    setIsFetching(true);
    try {
      const memberId = encryptedUserId || (await resolveMemberId?.());
      if (!mounted.current) return null;
      if (!memberId) throw new Error('회원 ID가 없습니다.');
      const member = {
        ...(await getUserDetailAPI(memberId)),
        encryptedUserId: memberId,
      };
      if (!mounted.current) return null;
      setMemberInfo(member);
      return member;
    } catch {
      if (mounted.current) toast.error('회원 정보를 불러오지 못했습니다.');
      return null;
    } finally {
      if (mounted.current) setIsFetching(false);
    }
  };

  const handleInfoClick = async () => {
    setIsPopoverOpen(false);
    const member = await fetchMemberInfo();
    if (member) setIsInfoModalOpen(true);
  };

  const handleSanctionClick = async () => {
    setIsPopoverOpen(false);
    const member = await fetchMemberInfo();
    if (member) setIsSanctionModalOpen(true);
  };

  const handleActivityClick = async (
    path:
      | typeof PATHS.POST_MANAGE
      | typeof PATHS.POST_COMMENTS
      | typeof PATHS.REVIEW_EXAM
  ) => {
    setIsPopoverOpen(false);
    // 회원 조회를 기다리기 전에 열어야 브라우저가 사용자 동작으로 인식한다.
    const tab = window.open('about:blank', '_blank');
    if (!tab) {
      toast.error(
        '새 탭을 열 수 없습니다. 브라우저의 팝업 설정을 확인해 주세요.'
      );
      return;
    }
    tab.opener = null;

    const member = await fetchMemberInfo();
    if (!member) {
      tab.close();
      return;
    }

    if (!member.loginId?.trim()) {
      tab.close();
      toast.error('아이디 정보가 없어 작성 내역을 검색할 수 없습니다.');
      return;
    }

    const params = new URLSearchParams({
      keywordAuthor: member.loginId,
      page: '1',
    });
    const url = new URL(path, window.location.origin);
    url.search = params.toString();
    if (!tab.closed) tab.location.replace(url.href);
  };

  const handleCopyLoginId = async () => {
    setIsPopoverOpen(false);
    const member = await fetchMemberInfo();
    if (!member) return;

    if (!member.loginId?.trim()) {
      toast.error('복사할 아이디가 없습니다.');
      return;
    }

    try {
      await navigator.clipboard.writeText(member.loginId);
      toast.success('아이디를 복사했습니다.');
    } catch {
      toast.error('아이디를 복사하지 못했습니다.');
    }
  };

  if (!canViewMemberInfo && !onViewNotices)
    return <span className={className}>{displayName}</span>;

  return (
    <div
      className={cn('max-w-full min-w-0', className)}
      onClick={(event) => event.stopPropagation()}
    >
      <DropdownMenu open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
        <DropdownMenu.Trigger asChild>
          <button
            type='button'
            title={displayName}
            disabled={isFetching}
            aria-busy={isFetching}
            className='group hover:bg-accent focus-visible:ring-ring -mx-1 flex max-w-[calc(100%+0.5rem)] min-w-0 cursor-pointer items-center gap-1 rounded-sm px-1 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:cursor-wait'
            onClick={(event) => event.stopPropagation()}
          >
            <span className='truncate'>{displayName}</span>
            {isFetching ? (
              <Loader2
                className='text-muted-foreground size-3.5 shrink-0 animate-spin'
                aria-hidden='true'
              />
            ) : (
              <ChevronDown
                className='text-muted-foreground size-3.5 shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-180 motion-reduce:transition-none'
                aria-hidden='true'
              />
            )}
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content
          align='start'
          sideOffset={4}
          className='w-44 rounded-lg shadow-md'
          onClick={(event) => event.stopPropagation()}
        >
          {canViewMemberInfo && (
            <DropdownMenu.Item onSelect={() => void handleInfoClick()}>
              <UserRound aria-hidden='true' />
              회원 정보
            </DropdownMenu.Item>
          )}
          {hasMemberIdentity && !onViewNotices && (
            <>
              <DropdownMenu.Item
                onSelect={() => void handleActivityClick(PATHS.POST_MANAGE)}
              >
                <FileText aria-hidden='true' />
                작성 게시글
                <ExternalLink className='ml-auto size-3.5' aria-hidden='true' />
              </DropdownMenu.Item>
              <DropdownMenu.Item
                onSelect={() => void handleActivityClick(PATHS.POST_COMMENTS)}
              >
                <MessageSquare aria-hidden='true' />
                작성 댓글
                <ExternalLink className='ml-auto size-3.5' aria-hidden='true' />
              </DropdownMenu.Item>
              <DropdownMenu.Item
                onSelect={() => void handleActivityClick(PATHS.REVIEW_EXAM)}
              >
                <BookOpen aria-hidden='true' />
                작성 시험후기
                <ExternalLink className='ml-auto size-3.5' aria-hidden='true' />
              </DropdownMenu.Item>
            </>
          )}
          {onViewNotices && (
            <DropdownMenu.Item
              onSelect={() => {
                setIsPopoverOpen(false);
                onViewNotices();
              }}
            >
              <FileText aria-hidden='true' />
              작성한 공지글
            </DropdownMenu.Item>
          )}
          {canViewMemberInfo && (
            <>
              <DropdownMenu.Separator />
              <DropdownMenu.Item
                className='text-primary hover:bg-primary/10 focus:text-primary focus:hover:bg-primary/10 font-medium'
                onSelect={() => void handleCopyLoginId()}
              >
                <Copy className='text-current' aria-hidden='true' />
                아이디 복사
              </DropdownMenu.Item>
            </>
          )}
          {canSanction && (
            <>
              <DropdownMenu.Separator />
              <DropdownMenu.Item
                variant='destructive'
                onSelect={() => void handleSanctionClick()}
              >
                <ShieldAlert aria-hidden='true' />
                제재하기
              </DropdownMenu.Item>
            </>
          )}
        </DropdownMenu.Content>
      </DropdownMenu>

      <MemberInfoModal
        isOpen={isInfoModalOpen}
        onClose={() => setIsInfoModalOpen(false)}
        memberInfo={memberInfo}
        encryptedUserId={memberInfo?.encryptedUserId ?? encryptedUserId}
      />

      {canSanction && (
        <SanctionModal
          isOpen={isSanctionModalOpen}
          onClose={() => setIsSanctionModalOpen(false)}
          memberInfo={memberInfo}
        />
      )}
    </div>
  );
}
