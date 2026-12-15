import { useMemo } from 'react';

import { DescriptionListModal } from '@/shared/components';
import { Badge } from '@/shared/components/ui';
import type { PushNotification } from '@/shared/types';

interface PushNotificationConfirmModalProps {
  isOpen: boolean;
  isEditing?: boolean;
  isLoading: boolean;
  onClose: () => void;
  onConfirm: () => void;
  data: PushNotification;
  targetDescription?: string;
  scheduledAt?: string;
  adId?: string;
}

export function PushNotificationConfirmModal({
  isOpen,
  isEditing,
  isLoading,
  onClose,
  onConfirm,
  data,
  targetDescription,
  scheduledAt,
  adId,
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
        value:
          data.targetType === 'ALL' ? (
            <div className='border-primary/20 bg-primary/5 flex flex-col items-start gap-2 rounded-md border p-3'>
              <Badge>전체 발송</Badge>
              <strong className='text-primary'>
                푸시 알림 허용 회원 전체에게 발송
              </strong>
              <p className='text-muted-foreground text-xs'>
                관리자 테스트 발송이 아닌 전체 회원 대상 발송이에요.
              </p>
            </div>
          ) : targetDescription ? (
            `일부 회원 (${targetDescription})`
          ) : (
            '관리자에게만 테스트 발송'
          ),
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
      title={isEditing ? '알림 예약 수정 확인' : '푸시 알림 전송 확인'}
      description={
        scheduledAt
          ? isEditing
            ? '아래 내용으로 발송 예약을 수정하시겠습니까?'
            : '아래 내용으로 푸시 알림 발송을 예약하시겠습니까?'
          : '아래 내용으로 푸시 알림을 전송하시겠습니까?'
      }
      items={CONFIRMATION_DATA}
      isPending={isLoading}
      action={{
        label: scheduledAt
          ? isEditing
            ? '예약 수정'
            : '예약 발송'
          : '즉시 발송',
        onClick: onConfirm,
        pendingLabel: scheduledAt
          ? isEditing
            ? '수정 중...'
            : '예약 중...'
          : '발송 중...',
      }}
    />
  );
}
