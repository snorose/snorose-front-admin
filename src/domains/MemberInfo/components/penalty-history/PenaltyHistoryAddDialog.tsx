import { useId, useMemo, useRef, useState } from 'react';

import { toast } from 'sonner';

import { ConfirmModal, Textarea } from '@/shared/components/ui';
import type { AdminBlacklistReq, MemberInfo } from '@/shared/types';
import { getErrorMessage } from '@/shared/utils';

import PenaltyHistoryAddConfirmDialog from '@/domains/MemberInfo/components/penalty-history/PenaltyHistoryAddConfirmDialog';
import {
  DemotionFields,
  Field,
  WarningFields,
} from '@/domains/MemberInfo/components/penalty-history/PenaltyHistoryAddFields';
import {
  type AddPenaltyMode,
  DEFAULT_BLACKLIST_REASON,
  DEFAULT_RELEGATION_REASON,
  DEFAULT_WARNING_REASON,
  type DemotionType,
  MEMO_MAX_LENGTH,
  PENALTY_ADD_BLOCKED_MESSAGE,
  RELEGATION_REASON_OPTIONS,
  getDemotionTypeLabel,
  getReasonLabel,
  getRelegationEndDateTimeLabel,
  getWarningCountByReason,
  isPenaltyAddTemporarilyBlocked,
} from '@/domains/MemberInfo/components/penalty-history/penalty-history-add-utils';
import { isPositiveInteger } from '@/domains/MemberInfo/components/penalty-history/penalty-history-utils';
import { BLACKLIST_DEMOTE_OPTIONS } from '@/domains/MemberInfo/constants/memberInfo';
import { isPermanentDemotionPenalty } from '@/domains/MemberInfo/utils/memberDirectory';

import { warnPenaltyAPI } from '@/apis';

type PenaltyHistoryAddDialogProps = {
  member: MemberInfo;
  mode: AddPenaltyMode | null;
  onApplied?: () => void | Promise<void>;
  onOpenChange: (open: boolean) => void;
};

export default function PenaltyHistoryAddDialog({
  member,
  mode,
  onApplied,
  onOpenChange,
}: PenaltyHistoryAddDialogProps) {
  const memoId = useId();
  const memoDescriptionId = useId();
  const [previousMode, setPreviousMode] = useState(mode);
  const [displayMode, setDisplayMode] = useState(mode);
  const [warningReason, setWarningReason] = useState(
    DEFAULT_WARNING_REASON?.value ?? ''
  );
  const [warningCount, setWarningCount] = useState(
    DEFAULT_WARNING_REASON?.warnCount ?? 1
  );
  const [demotionType, setDemotionType] = useState<DemotionType>('RELEGATION');
  const [demotionReason, setDemotionReason] = useState(
    DEFAULT_RELEGATION_REASON?.value ?? ''
  );
  const [relegationMonth, setRelegationMonth] = useState(
    DEFAULT_RELEGATION_REASON?.month ?? 1
  );
  const [customReason, setCustomReason] = useState('');
  const [memo, setMemo] = useState('');
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [invalidFieldName, setInvalidFieldName] = useState<string>();
  const fieldsRef = useRef<HTMLDivElement>(null);

  const isWarningMode = displayMode === 'WARNING';
  const isOpen = mode !== null;
  const isPenaltyBlocked = isPenaltyAddTemporarilyBlocked(member);
  const selectedReason = isWarningMode ? warningReason : demotionReason;
  const needsCustomReason = selectedReason === 'ETC';
  const title = isWarningMode ? '경고 추가' : '강등 추가';
  const relegationEndDateTime = getRelegationEndDateTimeLabel(relegationMonth);

  const demotionReasonOptions = useMemo(
    () =>
      demotionType === 'RELEGATION'
        ? RELEGATION_REASON_OPTIONS
        : BLACKLIST_DEMOTE_OPTIONS,
    [demotionType]
  );

  const resetForm = () => {
    setWarningReason(DEFAULT_WARNING_REASON?.value ?? '');
    setWarningCount(DEFAULT_WARNING_REASON?.warnCount ?? 1);
    setDemotionType('RELEGATION');
    setDemotionReason(DEFAULT_RELEGATION_REASON?.value ?? '');
    setRelegationMonth(DEFAULT_RELEGATION_REASON?.month ?? 1);
    setCustomReason('');
    setMemo('');
    setInvalidFieldName(undefined);
    setIsConfirmOpen(false);
  };

  // 닫히는 동안 기존 폼을 유지하고 다음에 열릴 때 초기화한다.
  if (mode !== previousMode) {
    setPreviousMode(mode);
    if (mode !== null) {
      setDisplayMode(mode);
      resetForm();
    }
  }

  const closeDialog = () => onOpenChange(false);

  const handleChangeWarningReason = (value: string) => {
    setInvalidFieldName(undefined);
    setWarningReason(value);
    setWarningCount(getWarningCountByReason(value));
    setCustomReason('');
  };

  const handleChangeDemotionType = (value: string) => {
    if (value !== 'RELEGATION' && value !== 'BLACKLIST') return;

    setDemotionType(value);
    setInvalidFieldName(undefined);
    setCustomReason('');

    if (value === 'RELEGATION') {
      setDemotionReason(DEFAULT_RELEGATION_REASON?.value ?? '');
      setRelegationMonth(DEFAULT_RELEGATION_REASON?.month ?? 1);
      return;
    }

    setDemotionReason(DEFAULT_BLACKLIST_REASON?.value ?? '');
  };

  const handleChangeDemotionReason = (value: string) => {
    setDemotionReason(value);
    setInvalidFieldName(undefined);
    setCustomReason('');

    if (demotionType !== 'RELEGATION') return;

    const option = RELEGATION_REASON_OPTIONS.find(
      (item) => item.value === value
    );
    setRelegationMonth(value === 'ETC' ? 1 : (option?.month ?? 1));
  };

  const validate = () => {
    if (!mode) return false;

    if (isPenaltyBlocked) {
      toast.error(PENALTY_ADD_BLOCKED_MESSAGE);
      return false;
    }

    if (isWarningMode && isPermanentDemotionPenalty(member)) {
      toast.error('영구강등 회원에게는 경고를 추가할 수 없습니다.');
      return false;
    }

    if (!selectedReason) {
      showValidationError(
        isWarningMode
          ? '경고 사유를 선택해주세요.'
          : '강등 사유를 선택해주세요.',
        isWarningMode ? 'warningReason' : 'demotionReason'
      );
      return false;
    }

    if (needsCustomReason && customReason.trim() === '') {
      showValidationError('상세 사유를 입력해주세요.', 'customReason');
      return false;
    }

    if (isWarningMode && !isPositiveInteger(warningCount)) {
      showValidationError(
        '경고 횟수는 1 이상의 정수여야 합니다.',
        'warningCount'
      );
      return false;
    }

    if (
      !isWarningMode &&
      demotionType === 'RELEGATION' &&
      !isPositiveInteger(relegationMonth)
    ) {
      showValidationError(
        '강등 기간은 1개월 이상의 정수여야 합니다.',
        'relegationMonth'
      );
      return false;
    }

    return true;
  };

  const showValidationError = (message: string, fieldName: string) => {
    toast.error(message);
    setInvalidFieldName(fieldName);
    const field = fieldsRef.current?.querySelector<HTMLElement>(
      `[name="${fieldName}"], [data-field-name="${fieldName}"]`
    );

    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleRequestSubmit = () => {
    if (!validate()) return;
    setIsConfirmOpen(true);
  };

  const handleConfirmSubmit = async () => {
    if (isSubmitting || !validate()) return;

    const payload = buildPayload({
      customReason,
      demotionType,
      isWarningMode,
      memo,
      member,
      needsCustomReason,
      relegationMonth,
      selectedReason,
      warningCount,
    });

    try {
      setIsSubmitting(true);
      await warnPenaltyAPI(payload);
      await onApplied?.();
      const reasonLabel = getReasonLabel(
        selectedReason,
        isWarningMode,
        demotionType
      );
      const displayReason = needsCustomReason
        ? `${reasonLabel} (${customReason.trim()})`
        : reasonLabel;
      toast.success(
        `${member.userName}님에게 ${isWarningMode ? '경고' : getDemotionTypeLabel(demotionType)}이 추가되었습니다. 사유: ${displayReason}`
      );
      closeDialog();
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          isWarningMode
            ? '경고 추가에 실패했습니다.'
            : '강등 추가에 실패했습니다.'
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <ConfirmModal
        isOpen={isOpen}
        title={title}
        description={`회원에게 ${isWarningMode ? '경고를' : '강등을'} 추가합니다.`}
        confirmText={title}
        confirmVariant='destructive'
        confirmDisabled={isPenaltyBlocked}
        isPending={isSubmitting}
        footerClassName='mt-3 gap-4'
        onClose={closeDialog}
        onConfirm={handleRequestSubmit}
      >
        {isPenaltyBlocked ? (
          <p
            role='alert'
            className='rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600'
          >
            {PENALTY_ADD_BLOCKED_MESSAGE}
          </p>
        ) : (
          <div ref={fieldsRef} className='flex flex-col gap-4'>
            {isWarningMode ? (
              <WarningFields
                customReason={customReason}
                invalidFieldName={invalidFieldName}
                needsCustomReason={needsCustomReason}
                onCustomReasonChange={(value) => {
                  setCustomReason(value);
                  setInvalidFieldName(undefined);
                }}
                onReasonChange={handleChangeWarningReason}
                onWarningCountChange={(value) => {
                  setWarningCount(value);
                  setInvalidFieldName(undefined);
                }}
                reason={warningReason}
                warningCount={warningCount}
              />
            ) : (
              <DemotionFields
                customReason={customReason}
                demotionReason={demotionReason}
                demotionReasonOptions={demotionReasonOptions}
                demotionType={demotionType}
                invalidFieldName={invalidFieldName}
                needsCustomReason={needsCustomReason}
                onCustomReasonChange={(value) => {
                  setCustomReason(value);
                  setInvalidFieldName(undefined);
                }}
                onDemotionReasonChange={handleChangeDemotionReason}
                onDemotionTypeChange={handleChangeDemotionType}
                onRelegationMonthChange={(value) => {
                  setRelegationMonth(value);
                  setInvalidFieldName(undefined);
                }}
                relegationEndDateTime={relegationEndDateTime}
                relegationMonth={relegationMonth}
              />
            )}

            <Field label='메모' htmlFor={memoId}>
              <Textarea
                id={memoId}
                aria-describedby={memoDescriptionId}
                value={memo}
                onChange={(event) => setMemo(event.target.value)}
                placeholder='관리자명: 내용'
                maxLength={MEMO_MAX_LENGTH}
                className='min-h-[120px] resize-none text-sm'
              />
              <p
                id={memoDescriptionId}
                className='text-right text-xs text-gray-500'
              >
                {memo.length}/{MEMO_MAX_LENGTH}
              </p>
            </Field>
          </div>
        )}
      </ConfirmModal>

      <PenaltyHistoryAddConfirmDialog
        demotionType={demotionType}
        isSubmitting={isSubmitting}
        isWarningMode={isWarningMode}
        member={member}
        memo={memo.trim()}
        onConfirm={handleConfirmSubmit}
        onOpenChange={setIsConfirmOpen}
        open={isOpen && isConfirmOpen && !isPenaltyBlocked}
        relegationEndDateTime={relegationEndDateTime}
        relegationMonth={relegationMonth}
        warningCount={warningCount}
      />
    </>
  );
}

function buildPayload({
  customReason,
  demotionType,
  isWarningMode,
  memo,
  member,
  needsCustomReason,
  relegationMonth,
  selectedReason,
  warningCount,
}: {
  customReason: string;
  demotionType: DemotionType;
  isWarningMode: boolean;
  memo: string;
  member: MemberInfo;
  needsCustomReason: boolean;
  relegationMonth: number;
  selectedReason: string;
  warningCount: number;
}): AdminBlacklistReq {
  const payload: AdminBlacklistReq = {
    encryptedUserId: member.encryptedUserId,
    type: isWarningMode ? 'WARNING' : demotionType,
    reason: selectedReason,
    customReason: needsCustomReason ? customReason.trim() : null,
    memo: memo.trim() || null,
  };

  if (isWarningMode) {
    payload.warningCount = needsCustomReason
      ? warningCount
      : getWarningCountByReason(selectedReason);
  }

  if (!isWarningMode && demotionType === 'RELEGATION') {
    payload.relegationMonth = relegationMonth;
  }

  return payload;
}
