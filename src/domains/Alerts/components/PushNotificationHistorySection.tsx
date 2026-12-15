import { useRef, useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import {
  ResultCount,
  SectionTitle,
  StatusBadge,
  type StatusBadgeTone,
  TableStateRow,
} from '@/shared/components';
import { Button, ConfirmModal, Table } from '@/shared/components/ui';
import type { AlertHistoryItem } from '@/shared/types';
import { formatDateTimeToMinutes, getErrorMessage } from '@/shared/utils';

import { PUSH_NOTIFICATION_HISTORY_QUERY_KEY } from '@/domains/Alerts/constants';

import {
  cancelPushNotificationAPI,
  getPushNotificationHistoryAPI,
} from '@/apis';

import { PushNotificationForm } from './PushNotificationForm';

const COLUMNS = [
  '이력 ID',
  '알림명',
  '발송 대상',
  '예약 일시',
  '상태',
  '요청 관리자',
  '요청 일시',
  '관리',
];
const TARGET_LABELS: Record<AlertHistoryItem['targetType'], string> = {
  ALL: '전체 회원',
  FILTERED: '일부 회원',
  TEST: '관리자 테스트',
};
const STATUS_LABELS: Record<
  AlertHistoryItem['status'],
  { label: string; tone: StatusBadgeTone }
> = {
  SCHEDULED: { label: '예약', tone: 'info' },
  CANCELED: { label: '예약 취소', tone: 'neutral' },
  SENDING: { label: '발송 중', tone: 'accent' },
  SUCCEEDED: { label: '성공', tone: 'success' },
  FAILED: { label: '실패', tone: 'danger' },
  PARTIAL_FAILED: { label: '일부 실패', tone: 'warning' },
};

export function PushNotificationHistorySection() {
  const queryClient = useQueryClient();
  const history = useQuery({
    queryKey: PUSH_NOTIFICATION_HISTORY_QUERY_KEY,
    queryFn: getPushNotificationHistoryAPI,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
  const [editing, setEditing] = useState<AlertHistoryItem>();
  const [canceling, setCanceling] = useState<AlertHistoryItem>();
  const cancelPending = useRef(false);

  const refresh = () =>
    queryClient.invalidateQueries({
      queryKey: PUSH_NOTIFICATION_HISTORY_QUERY_KEY,
    });

  const cancel = useMutation({
    mutationFn: (historyId: number) => cancelPushNotificationAPI(historyId),
    onSuccess: async () => {
      toast.success('알림 예약을 취소했어요.');
      await refresh();
      setCanceling(undefined);
    },
    onError: async (error) => {
      toast.error(getErrorMessage(error, '알림 예약 취소에 실패했어요.'));
      await refresh();
    },
    onSettled: () => {
      cancelPending.current = false;
    },
  });

  if (editing) {
    return (
      <section
        aria-labelledby='push-notification-reservation-title'
        className='flex w-full min-w-0 flex-col gap-4 border-t pt-6'
      >
        <div className='flex flex-col gap-1'>
          <SectionTitle id='push-notification-reservation-title'>
            푸시 알림 예약 수정
          </SectionTitle>
          <p className='text-muted-foreground text-sm'>
            목록에서 확인할 수 없는 제목, 본문, 링크, 메시지 유형과 대상 조건은
            확인 후 다시 입력해 주세요.
          </p>
        </div>
        <PushNotificationForm
          reservation={editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            void refresh();
          }}
        />
      </section>
    );
  }

  const items = history.data ?? [];

  return (
    <section
      aria-labelledby='push-notification-history-title'
      className='flex w-full min-w-0 flex-col gap-4 border-t pt-6'
    >
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <SectionTitle id='push-notification-history-title'>
          푸시 알림 발송 이력
        </SectionTitle>
        <div className='flex items-center gap-2'>
          <ResultCount
            totalCount={history.data?.length}
            status={
              history.isError
                ? 'error'
                : history.isPending
                  ? 'loading'
                  : 'ready'
            }
          />
          <Button
            type='button'
            variant='outline'
            size='sm'
            disabled={history.isFetching}
            onClick={() => void history.refetch()}
          >
            새로고침
          </Button>
        </div>
      </div>
      <div className='overflow-hidden rounded-lg border'>
        <Table className='[&_td]:text-center [&_th]:text-center'>
          <Table.Header>
            <Table.Row>
              {COLUMNS.map((label) => (
                <Table.Head key={label} scope='col'>
                  {label}
                </Table.Head>
              ))}
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {history.isPending && (
              <TableStateRow state='loading' colSpan={COLUMNS.length} />
            )}
            {history.isError && (
              <TableStateRow
                state='error'
                colSpan={COLUMNS.length}
                message={getErrorMessage(
                  history.error,
                  '알림 발송 이력을 불러오지 못했어요.'
                )}
              />
            )}
            {history.isSuccess && items.length === 0 && (
              <TableStateRow
                state='empty'
                colSpan={COLUMNS.length}
                message='알림 발송 이력이 없어요.'
              />
            )}
            {history.isSuccess &&
              items.map((item) => {
                const status = STATUS_LABELS[item.status];
                return (
                  <Table.Row key={item.id}>
                    <Table.Cell className='tabular-nums'>{item.id}</Table.Cell>
                    <Table.Cell className='min-w-40 break-words whitespace-normal'>
                      {item.name}
                    </Table.Cell>
                    <Table.Cell>
                      {TARGET_LABELS[item.targetType] ?? item.targetType}
                    </Table.Cell>
                    <Table.Cell className='tabular-nums'>
                      {item.scheduledAt === null
                        ? '즉시 발송'
                        : formatDateTimeToMinutes(item.scheduledAt)}
                    </Table.Cell>
                    <Table.Cell>
                      <StatusBadge tone={status?.tone ?? 'neutral'}>
                        {status?.label ?? item.status}
                      </StatusBadge>
                    </Table.Cell>
                    <Table.Cell>{item.adminUserId}</Table.Cell>
                    <Table.Cell className='tabular-nums'>
                      {formatDateTimeToMinutes(item.createdAt)}
                    </Table.Cell>
                    <Table.Cell>
                      {item.status === 'SCHEDULED' ? (
                        <div className='flex justify-center gap-2'>
                          <Button
                            type='button'
                            size='sm'
                            variant='outline'
                            disabled={history.isFetching}
                            aria-label={`${item.name} 예약 수정`}
                            onClick={() => setEditing(item)}
                          >
                            수정
                          </Button>
                          <Button
                            type='button'
                            size='sm'
                            variant='outline'
                            disabled={history.isFetching}
                            aria-label={`${item.name} 예약 취소`}
                            onClick={() => setCanceling(item)}
                          >
                            취소
                          </Button>
                        </div>
                      ) : (
                        <span className='text-muted-foreground'>–</span>
                      )}
                    </Table.Cell>
                  </Table.Row>
                );
              })}
          </Table.Body>
        </Table>
      </div>
      <ConfirmModal
        isOpen={Boolean(canceling)}
        title='알림 예약 취소'
        description={`‘${canceling?.name ?? ''}’의 발송 예약을 취소하시겠어요?`}
        closeText='닫기'
        confirmText={cancel.isPending ? '취소 중…' : '예약 취소'}
        confirmVariant='destructive'
        isPending={cancel.isPending}
        onClose={() => setCanceling(undefined)}
        onConfirm={() => {
          if (!canceling || cancelPending.current) return;
          cancelPending.current = true;
          cancel.mutate(canceling.id);
        }}
      />
    </section>
  );
}
