import { useRef, useState } from 'react';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { MoreHorizontalIcon, Pencil, Search, XCircle } from 'lucide-react';
import { toast } from 'sonner';

import {
  MemberInfoPopover,
  PaginationBar,
  RefreshButton,
  ResultCount,
  SearchableSelect,
  SectionTitle,
  StatusBadge,
  type StatusBadgeTone,
  TableStateRow,
} from '@/shared/components';
import {
  Button,
  ConfirmModal,
  DropdownMenu,
  InputGroup,
  Select,
  Table,
} from '@/shared/components/ui';
import type { AlertHistoryItem, AlertHistoryPage } from '@/shared/types';
import { formatDateTimeToMinutes, getErrorMessage } from '@/shared/utils';

import { PUSH_NOTIFICATION_HISTORY_QUERY_KEY } from '@/domains/Alerts/constants';

import {
  cancelPushNotificationAPI,
  getMemberIdByNickname,
  getPushNotificationHistoryAPI,
} from '@/apis';

import { PushNotificationForm } from './PushNotificationForm';

const COLUMNS = [
  'ID',
  '상태',
  '알림명',
  '발송 대상',
  '메시지 유형',
  '발송 시점',
  '요청 관리자',
  '요청 일시',
];
const COLUMN_COUNT = COLUMNS.length + 1;
const TARGET_LABELS: Record<AlertHistoryItem['targetType'], string> = {
  ALL: '전체 회원',
  FILTERED: '일부 회원',
  TEST: '관리자 테스트',
};
const CONTENT_TYPE_LABELS = {
  INTERNAL: '정보성',
  AD: '광고성',
} satisfies Record<NonNullable<AlertHistoryItem['contentType']>, string>;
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

const HISTORY_FILTERS = [
  {
    key: 'target',
    label: '전체 발송 대상',
    options: Object.entries(TARGET_LABELS),
  },
  {
    key: 'content',
    label: '전체 메시지 유형',
    options: Object.entries(CONTENT_TYPE_LABELS),
  },
] as const;

const HISTORY_PAGE_SIZE = 10;

const DEFAULT_HISTORY_FILTERS = { target: 'all', content: 'all' };

const MOCK_REQUEST_ADMIN_OPTIONS = Array.from({ length: 10 }, (_, index) => {
  const admin = `admin${index + 1}`;
  return { value: admin, label: admin };
});

export function PushNotificationHistorySection() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [historyFilters, setHistoryFilters] = useState(DEFAULT_HISTORY_FILTERS);
  const [requestAdminFilter, setRequestAdminFilter] = useState('ALL');
  const hasFilters = Boolean(
    appliedKeyword ||
      statusFilter ||
      historyFilters.target !== 'all' ||
      historyFilters.content !== 'all' ||
      requestAdminFilter !== 'ALL'
  );
  const history = useQuery({
    queryKey: [
      ...PUSH_NOTIFICATION_HISTORY_QUERY_KEY,
      hasFilters ? 'all' : page,
    ],
    queryFn: async ({ signal }) => {
      if (!hasFilters) return getPushNotificationHistoryAPI(page, signal);

      // The current endpoint only accepts a page number.
      const first = await getPushNotificationHistoryAPI(1, signal);
      const records = new Map(first.data.map((item) => [item.id, item]));
      for (let nextPage = 2; nextPage <= first.totalPage; nextPage += 1) {
        const result = await getPushNotificationHistoryAPI(nextPage, signal);
        for (const item of result.data) records.set(item.id, item);
        if (!result.hasNext) break;
      }
      return { ...first, data: [...records.values()] };
    },
    placeholderData: keepPreviousData,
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

  const firstPage = queryClient.getQueryData<AlertHistoryPage>([
    ...PUSH_NOTIFICATION_HISTORY_QUERY_KEY,
    1,
  ]);
  const isLoadingPage = history.isPending || history.isPlaceholderData;
  const records = history.isPlaceholderData ? [] : (history.data?.data ?? []);
  const filtered = hasFilters
    ? records.filter(
        (item) =>
          item.name.toLowerCase().includes(appliedKeyword) &&
          (!statusFilter || item.status === statusFilter) &&
          (historyFilters.target === 'all' ||
            item.targetType === historyFilters.target) &&
          (historyFilters.content === 'all' ||
            item.contentType === historyFilters.content) &&
          (requestAdminFilter === 'ALL' ||
            (item.adminUserNickname ?? item.adminUserId) === requestAdminFilter)
      )
    : records;
  const totalPage = hasFilters
    ? Math.ceil(filtered.length / HISTORY_PAGE_SIZE)
    : (history.data?.totalPage ?? firstPage?.totalPage ?? 0);
  const currentPage = hasFilters
    ? Math.min(page, Math.max(1, totalPage))
    : page;
  const items = hasFilters
    ? filtered.slice(
        (currentPage - 1) * HISTORY_PAGE_SIZE,
        currentPage * HISTORY_PAGE_SIZE
      )
    : filtered;
  const totalCount = hasFilters
    ? isLoadingPage
      ? undefined
      : filtered.length
    : history.data?.totalCount;

  return (
    <section
      aria-labelledby='push-notification-history-title'
      className='flex w-full min-w-0 flex-col gap-1'
    >
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <SectionTitle id='push-notification-history-title'>
          푸시 알림 발송 이력
        </SectionTitle>
        <div className='flex items-center gap-2'>
          <ResultCount
            totalCount={totalCount}
            status={
              history.isError ? 'error' : isLoadingPage ? 'loading' : 'ready'
            }
          />
          <RefreshButton
            isFetching={history.isFetching}
            onRefresh={() => void history.refetch()}
          />
        </div>
      </div>
      <form
        aria-label='발송 이력 검색 및 필터'
        onSubmit={(event) => {
          event.preventDefault();
          setAppliedKeyword(keyword.trim().toLowerCase());
          setPage(1);
        }}
        className='grid grid-cols-2 gap-2 rounded-lg border p-3 sm:grid-cols-4 xl:grid-cols-[minmax(12rem,2fr)_repeat(4,minmax(0,1fr))]'
      >
        <InputGroup className='bg-muted col-span-full border-transparent shadow-none xl:col-span-1'>
          <InputGroup.Addon>
            <Search aria-hidden='true' />
          </InputGroup.Addon>
          <InputGroup.Input
            type='text'
            role='searchbox'
            aria-label='발송 이력 검색'
            placeholder='알림명 검색'
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
          />
        </InputGroup>
        <div className='flex min-w-0 items-center gap-1'>
          <Select
            value={statusFilter}
            onValueChange={(value) => {
              setStatusFilter(value);
              setPage(1);
            }}
          >
            <Select.Trigger
              aria-label='전체 상태'
              className='bg-muted w-full min-w-0 border-transparent shadow-none'
            >
              <Select.Value placeholder='전체 상태' />
            </Select.Trigger>
            <Select.Content>
              {Object.entries(STATUS_LABELS).map(([value, { label, tone }]) => (
                <Select.Item key={value} value={value}>
                  <StatusBadge tone={tone}>{label}</StatusBadge>
                </Select.Item>
              ))}
            </Select.Content>
          </Select>
          {statusFilter && (
            <Button
              type='button'
              variant='ghost'
              size='icon-sm'
              aria-label='상태 필터 초기화'
              onClick={() => {
                setStatusFilter('');
                setPage(1);
              }}
            >
              <XCircle aria-hidden='true' />
            </Button>
          )}
        </div>
        {HISTORY_FILTERS.map(({ key, label, options }) => (
          <Select
            key={key}
            value={historyFilters[key]}
            onValueChange={(value) => {
              setHistoryFilters((current) => ({ ...current, [key]: value }));
              setPage(1);
            }}
          >
            <Select.Trigger
              aria-label={label}
              className='bg-muted w-full border-transparent shadow-none'
            >
              <Select.Value />
            </Select.Trigger>
            <Select.Content>
              <Select.Item value='all'>{label}</Select.Item>
              {options.map(([value, text]) => (
                <Select.Item key={value} value={value}>
                  {text}
                </Select.Item>
              ))}
            </Select.Content>
          </Select>
        ))}
        <SearchableSelect
          label='요청 관리자'
          placeholder='전체'
          options={MOCK_REQUEST_ADMIN_OPTIONS}
          value={requestAdminFilter}
          onValueChange={(value) => {
            setRequestAdminFilter(value);
            setPage(1);
          }}
          inlineLabel
        />
        <div className='col-span-full flex justify-end gap-2'>
          <Button
            type='button'
            size='sm'
            variant='outline'
            className='h-9 min-w-24 shadow-none'
            aria-label='검색 조건 초기화'
            onClick={() => {
              setKeyword('');
              setAppliedKeyword('');
              setPage(1);
              setStatusFilter('');
              setHistoryFilters(DEFAULT_HISTORY_FILTERS);
              setRequestAdminFilter('ALL');
            }}
          >
            초기화
          </Button>
          <Button type='submit' size='sm' className='h-9 min-w-24 shadow-none'>
            검색
          </Button>
        </div>
      </form>
      <div
        className='overflow-hidden rounded-lg border'
        aria-busy={history.isFetching}
      >
        <Table className='text-[13px] [&_td]:text-center [&_th]:text-center'>
          <Table.Header>
            <Table.Row>
              {COLUMNS.map((label) => (
                <Table.Head key={label} scope='col'>
                  {label}
                </Table.Head>
              ))}
              <Table.Head scope='col' className='w-16'>
                관리
              </Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {isLoadingPage && (
              <TableStateRow state='loading' colSpan={COLUMN_COUNT} />
            )}
            {history.isError && (
              <TableStateRow
                state='error'
                colSpan={COLUMN_COUNT}
                message={getErrorMessage(
                  history.error,
                  '알림 발송 이력을 불러오지 못했어요.'
                )}
              />
            )}
            {history.isSuccess && !isLoadingPage && items.length === 0 && (
              <TableStateRow
                state='empty'
                colSpan={COLUMN_COUNT}
                message={
                  hasFilters
                    ? '검색 조건에 맞는 발송 이력이 없어요.'
                    : '알림 발송 이력이 없어요.'
                }
              />
            )}
            {items.map((item) => {
              const status = STATUS_LABELS[item.status];
              const nickname = item.adminUserNickname?.trim();
              return (
                <Table.Row key={item.id}>
                  <Table.Cell variant='numeric-id'>{item.id}</Table.Cell>
                  <Table.Cell>
                    <StatusBadge tone={status?.tone ?? 'neutral'}>
                      {status?.label ?? item.status}
                    </StatusBadge>
                  </Table.Cell>
                  <Table.Cell className='min-w-40 font-medium break-words whitespace-normal'>
                    {item.name}
                  </Table.Cell>
                  <Table.Cell>
                    {TARGET_LABELS[item.targetType] ?? item.targetType}
                  </Table.Cell>
                  <Table.Cell className='whitespace-nowrap'>
                    {item.contentType
                      ? (CONTENT_TYPE_LABELS[item.contentType] ?? '—')
                      : '—'}
                  </Table.Cell>
                  <Table.Cell
                    className={
                      item.scheduledAt === null
                        ? undefined
                        : 'font-medium tabular-nums'
                    }
                  >
                    {item.scheduledAt === null
                      ? '즉시 발송'
                      : formatDateTimeToMinutes(item.scheduledAt)}
                  </Table.Cell>
                  <Table.Cell className='w-[120px] max-w-[120px]'>
                    {nickname ? (
                      <MemberInfoPopover
                        key={nickname}
                        encryptedUserId=''
                        displayName={nickname}
                        resolveMemberId={() => getMemberIdByNickname(nickname)}
                        showSanctionAction={false}
                      />
                    ) : (
                      <span className='block truncate' title={item.adminUserId}>
                        {item.adminUserId ?? '—'}
                      </span>
                    )}
                  </Table.Cell>
                  <Table.Cell variant='date-time'>
                    {formatDateTimeToMinutes(item.createdAt)}
                  </Table.Cell>
                  <Table.Cell className='h-12 min-w-16'>
                    {item.status === 'SCHEDULED' && (
                      <DropdownMenu>
                        <DropdownMenu.Trigger asChild>
                          <Button
                            type='button'
                            variant='ghost'
                            size='icon-sm'
                            className='align-middle'
                            disabled={history.isFetching || history.isError}
                            aria-label={`${item.name} 예약 관리 메뉴 열기`}
                          >
                            <MoreHorizontalIcon aria-hidden='true' />
                          </Button>
                        </DropdownMenu.Trigger>
                        <DropdownMenu.Content align='end'>
                          <DropdownMenu.Item
                            disabled={history.isFetching || history.isError}
                            onSelect={() => setEditing(item)}
                          >
                            <Pencil aria-hidden='true' />
                            수정
                          </DropdownMenu.Item>
                          <DropdownMenu.Item
                            disabled={history.isFetching || history.isError}
                            variant='destructive'
                            onSelect={() => setCanceling(item)}
                          >
                            <XCircle aria-hidden='true' />
                            예약 취소
                          </DropdownMenu.Item>
                        </DropdownMenu.Content>
                      </DropdownMenu>
                    )}
                  </Table.Cell>
                </Table.Row>
              );
            })}
          </Table.Body>
        </Table>
      </div>
      {totalPage > 1 && (
        <PaginationBar
          currentPage={currentPage}
          totalPage={totalPage}
          onPageChange={setPage}
        />
      )}
      {editing && (
        <PushNotificationForm
          key={editing.id}
          reservation={editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            void refresh();
          }}
        />
      )}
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
