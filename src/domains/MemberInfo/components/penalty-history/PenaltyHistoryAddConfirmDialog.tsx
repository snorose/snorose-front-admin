import { ConfirmModal } from '@/shared/components/ui';
import type { MemberInfo } from '@/shared/types';

import type { DemotionType } from '@/domains/MemberInfo/components/penalty-history/penalty-history-add-utils';

type PenaltyHistoryAddConfirmDialogProps = {
  demotionType: DemotionType;
  isSubmitting: boolean;
  isWarningMode: boolean;
  member: MemberInfo;
  onConfirm: () => void | Promise<void>;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  relegationEndDateTime: string;
  relegationMonth: number;
  warningCount: number;
};

export default function PenaltyHistoryAddConfirmDialog({
  demotionType,
  isSubmitting,
  isWarningMode,
  member,
  onConfirm,
  onOpenChange,
  open,
  relegationEndDateTime,
  relegationMonth,
  warningCount,
}: PenaltyHistoryAddConfirmDialogProps) {
  return (
    <ConfirmModal
      isOpen={open}
      title={`${isWarningMode ? '경고' : '강등'} 추가 확인`}
      description={
        <ConfirmDescription
          demotionType={demotionType}
          isWarningMode={isWarningMode}
          member={member}
          relegationEndDateTime={relegationEndDateTime}
          relegationMonth={relegationMonth}
          warningCount={warningCount}
        />
      }
      confirmText={isSubmitting ? '처리 중' : '확인'}
      confirmVariant='destructive'
      isPending={isSubmitting}
      footerClassName='mt-3 gap-4'
      onClose={() => onOpenChange(false)}
      onConfirm={onConfirm}
    />
  );
}

function ConfirmDescription({
  demotionType,
  isWarningMode,
  member,
  relegationEndDateTime,
  relegationMonth,
  warningCount,
}: {
  demotionType: DemotionType;
  isWarningMode: boolean;
  member: MemberInfo;
  relegationEndDateTime: string;
  relegationMonth: number;
  warningCount: number;
}) {
  if (isWarningMode) {
    return (
      <>
        {member.userName}({member.studentNumber}) 회원을{' '}
        <span className='text-rose-600'>{warningCount}회</span> 경고
        적용하시겠습니까?
      </>
    );
  }

  if (demotionType === 'BLACKLIST') {
    return (
      <>
        {member.userName}({member.studentNumber}) 회원을{' '}
        <span className='text-rose-600'>영구강등</span>하시겠습니까?
      </>
    );
  }

  return (
    <>
      {member.userName}({member.studentNumber}) 회원을{' '}
      <span className='text-rose-600'>{relegationMonth}개월</span> 동안
      강등하시겠습니까? 종료 일자는{' '}
      <span className='text-rose-600'>{relegationEndDateTime}</span> 입니다.
    </>
  );
}
