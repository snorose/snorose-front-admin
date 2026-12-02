import { DescriptionListModal } from '@/shared/components';
import type { MemberInfo } from '@/shared/types';

import {
  type DemotionType,
  getDemotionTypeLabel,
} from '@/domains/MemberInfo/components/penalty-history/penalty-history-add-utils';

type PenaltyHistoryAddConfirmDialogProps = {
  demotionType: DemotionType;
  isSubmitting: boolean;
  isWarningMode: boolean;
  member: MemberInfo;
  memo: string;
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
  memo,
  onConfirm,
  onOpenChange,
  open,
  relegationEndDateTime,
  relegationMonth,
  warningCount,
}: PenaltyHistoryAddConfirmDialogProps) {
  const sanctionType = isWarningMode
    ? '경고'
    : getDemotionTypeLabel(demotionType);

  return (
    <DescriptionListModal
      open={open}
      onClose={() => onOpenChange(false)}
      title={isWarningMode ? '경고 추가 확인' : '강등 추가 확인'}
      description='아래 내용으로 제재를 적용하시겠습니까?'
      className='max-h-[80dvh] overflow-y-auto'
      items={[
        { label: '이름', value: member.userName },
        { label: '학번', value: member.studentNumber },
        { label: '제재 유형', value: sanctionType },
        ...(isWarningMode
          ? [{ label: '경고 횟수', value: `${warningCount}회` }]
          : []),
        ...(!isWarningMode && demotionType === 'RELEGATION'
          ? [
              { label: '강등 기간', value: `${relegationMonth}개월` },
              { label: '종료 예정일', value: relegationEndDateTime },
            ]
          : []),
        ...(memo ? [{ label: '메모', value: memo }] : []),
      ]}
      isPending={isSubmitting}
      action={{
        label: '확인',
        variant: 'destructive',
        onClick: onConfirm,
      }}
    />
  );
}
