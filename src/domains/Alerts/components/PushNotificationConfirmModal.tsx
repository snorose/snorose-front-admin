import { useMemo } from 'react';

import { DescriptionListModal } from '@/shared/components';
import type { PushNotification } from '@/shared/types';

interface PushNotificationConfirmModalProps {
  isOpen: boolean;
  isLoading: boolean;
  onClose: () => void;
  onConfirm: () => void;
  data: PushNotification;
  targetDescription?: string;
  scheduledAt?: string;
  adId?: string;
  previewOnly?: boolean;
}

export function PushNotificationConfirmModal({
  isOpen,
  isLoading,
  onClose,
  onConfirm,
  data,
  targetDescription,
  scheduledAt,
  adId,
  previewOnly = false,
}: PushNotificationConfirmModalProps) {
  const CONFIRMATION_DATA = useMemo(
    () => [
      { label: '알림명', value: data.name },
      { label: '알림 제목', value: data.title },
      { label: '알림 내용', value: data.body },
      {
        label: 'URL',
        value: `${data.url} (${data.isExternal ? '외부 URL' : '스노로즈 내부 URL'})`,
      },
      {
        label: '메시지 유형',
        value: data.isMarketing ? '광고성' : '정보성',
      },
      {
        label: '발송 대상',
        value: targetDescription
          ? `일부 회원 (${targetDescription})`
          : data.targetType === 'TEST'
            ? '관리자에게만 테스트 발송'
            : '푸시 알림 허용 회원 전체에게 발송',
      },
      {
        label: '발송 시점',
        value: scheduledAt
          ? `${scheduledAt.replace('T', ' ')} (서울 시간)`
          : '즉시 발송',
      },
      ...(adId ? [{ label: '광고 식별자', value: adId }] : []),
    ],
    [data, targetDescription, scheduledAt, adId]
  );

  return (
    <DescriptionListModal
      open={isOpen}
      onClose={onClose}
      title='푸시 알림 전송 확인'
      description={
        previewOnly
          ? '입력 내용 미리보기예요. 이 옵션은 API 연동 후 발송할 수 있어요.'
          : '아래 내용으로 푸시 알림을 전송하시겠습니까?'
      }
      items={CONFIRMATION_DATA}
      isPending={isLoading}
      action={{
        label: scheduledAt ? '예약 발송' : '즉시 발송',
        disabled: previewOnly,
        onClick: onConfirm,
        pendingLabel: '발송 중...',
      }}
    />
  );
}
