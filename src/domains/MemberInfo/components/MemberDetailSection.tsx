import { useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Loader2, Pencil, UserRound } from 'lucide-react';

import { SectionTitle, StatusBadge } from '@/shared/components';
import { Button } from '@/shared/components/ui';
import type {
  BlacklistHistoryItem,
  EditMemberInfo,
  MemberInfo,
} from '@/shared/types';

import MemberActivitySection from '@/domains/MemberInfo/components/MemberActivitySection';
import { SectionCard } from '@/domains/MemberInfo/components/MemberDetailCard';
import MemberDetailInfoGrid from '@/domains/MemberInfo/components/MemberDetailInfoGrid';
import MemberInfoEditForm from '@/domains/MemberInfo/components/MemberInfoEditForm';
import MemberPenaltySummaryCard from '@/domains/MemberInfo/components/MemberPenaltySummaryCard';
import MemberPointAdjustmentDialog from '@/domains/MemberInfo/components/MemberPointAdjustmentDialog';
import MemberPointHistoryDialog from '@/domains/MemberInfo/components/MemberPointHistoryDialog';
import MemberPointSection from '@/domains/MemberInfo/components/MemberPointSection';
import MemberWithdrawalSection from '@/domains/MemberInfo/components/MemberWithdrawalSection';
import { MEMBER_INFO_EDIT_FORM_ID } from '@/domains/MemberInfo/constants/memberInfo';
import { memberPointHistoryQueryKey } from '@/domains/MemberInfo/hooks/useMemberPointHistory';
import {
  formatDisplayValue,
  getRoleBadgeMeta,
} from '@/domains/MemberInfo/utils/memberDirectory';

type MemberDetailSectionProps = {
  isDetailLoading: boolean;
  isEdit: boolean;
  isPenaltyHistoryLoading: boolean;
  member: MemberInfo;
  penaltyHistory: BlacklistHistoryItem[];
  penaltyHistoryTotalCount: number;
  hasNextPenaltyHistory: boolean;
  onBack: () => void;
  onEditCancel: () => void;
  onEditStart: () => void;
  onChangedPenaltyHistory?: () => void | Promise<void>;
  onLoadMorePenaltyHistory: () => void | Promise<void>;
  onOpenPenaltyHistory?: () => void | Promise<void>;
  onPointAdjusted: () => void | Promise<void>;
  onSaveEdit: (changes: Partial<EditMemberInfo>) => void | Promise<void>;
};

export default function MemberDetailSection({
  isDetailLoading,
  isEdit,
  isPenaltyHistoryLoading,
  hasNextPenaltyHistory,
  member,
  penaltyHistory,
  penaltyHistoryTotalCount,
  onBack,
  onChangedPenaltyHistory,
  onEditCancel,
  onEditStart,
  onLoadMorePenaltyHistory,
  onOpenPenaltyHistory,
  onPointAdjusted,
  onSaveEdit,
}: MemberDetailSectionProps) {
  const [isPointDialogOpen, setIsPointDialogOpen] = useState(false);
  const [isPointHistoryOpen, setIsPointHistoryOpen] = useState(false);
  const queryClient = useQueryClient();
  const roleBadge = getRoleBadgeMeta(member.userRoleId);
  const roleLabel = roleBadge.label;

  return (
    <article className='flex w-full min-w-0 flex-col gap-6'>
      <div className='flex flex-wrap items-start justify-between gap-4'>
        <div className='flex min-w-0 items-center gap-3'>
          <Button
            type='button'
            variant='outline'
            size='icon'
            onClick={onBack}
            aria-label='회원 목록으로 돌아가기'
          >
            <ArrowLeft className='h-4 w-4' />
          </Button>

          <div className='flex min-w-0 items-center gap-2'>
            <SectionTitle className='min-w-0 text-2xl wrap-break-word'>
              {member.userName} ({formatDisplayValue(member.studentNumber)})
            </SectionTitle>
            <span className='inline-flex shrink-0 items-center self-center'>
              <StatusBadge tone={roleBadge.tone}>{roleLabel}</StatusBadge>
            </span>
          </div>
        </div>

        {isDetailLoading && (
          <div className='inline-flex items-center gap-2 rounded-full bg-slate-100 px-4 py-2 text-sm font-medium text-slate-600'>
            <Loader2 className='h-4 w-4 animate-spin' />
            회원 정보를 불러오는 중입니다.
          </div>
        )}
      </div>

      <div className='grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]'>
        <SectionCard
          icon={UserRound}
          title='회원 정보'
          action={
            !isEdit ? (
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={onEditStart}
              >
                <Pencil aria-hidden='true' />
                수정
              </Button>
            ) : (
              <div className='flex items-center gap-2'>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={onEditCancel}
                >
                  취소
                </Button>
                <Button
                  type='submit'
                  size='sm'
                  form={MEMBER_INFO_EDIT_FORM_ID}
                  disabled={isDetailLoading}
                >
                  완료
                </Button>
              </div>
            )
          }
        >
          {!isEdit ? (
            <MemberDetailInfoGrid member={member} roleLabel={roleLabel} />
          ) : (
            <MemberInfoEditForm member={member} onSubmit={onSaveEdit} />
          )}
        </SectionCard>

        <div className='flex min-w-0 flex-col gap-6'>
          <MemberPenaltySummaryCard
            hasNextPenaltyHistory={hasNextPenaltyHistory}
            isPenaltyHistoryLoading={isPenaltyHistoryLoading}
            member={member}
            onChangedPenaltyHistory={onChangedPenaltyHistory}
            onLoadMorePenaltyHistory={onLoadMorePenaltyHistory}
            onOpenPenaltyHistory={onOpenPenaltyHistory}
            penaltyHistory={penaltyHistory}
            penaltyHistoryTotalCount={penaltyHistoryTotalCount}
          />
          <MemberPointSection
            pointBalance={member.pointBalance}
            onPointAdjustmentOpen={() => setIsPointDialogOpen(true)}
            onPointHistoryOpen={() => setIsPointHistoryOpen(true)}
          />
          <MemberActivitySection
            nickname={member.nickname}
            studentNumber={member.studentNumber}
            encryptedUserId={member.encryptedUserId}
          />
          <MemberWithdrawalSection />
        </div>
      </div>

      <MemberPointAdjustmentDialog
        member={member}
        onAdjusted={async () => {
          await queryClient.invalidateQueries({
            queryKey: memberPointHistoryQueryKey(member.encryptedUserId),
          });
          await onPointAdjusted();
        }}
        open={isPointDialogOpen}
        onOpenChange={setIsPointDialogOpen}
      />
      <MemberPointHistoryDialog
        key={member.encryptedUserId}
        member={member}
        open={isPointHistoryOpen}
        onOpenChange={setIsPointHistoryOpen}
      />
    </article>
  );
}
