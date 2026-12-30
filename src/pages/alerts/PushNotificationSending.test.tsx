import type { ComponentProps } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import type { AlertHistoryPage } from '@/shared/types';

import {
  getPushNotificationHistoryAPI,
  getPushNotificationRecipientCountAPI,
  postPushNotificationAPI,
} from '@/apis';

import PushNotificationPage from './PushNotificationPage';

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <PushNotificationPage />
    </QueryClientProvider>
  );
}

vi.mock('@/apis', () => ({
  getPushNotificationHistoryAPI: vi.fn().mockResolvedValue({
    data: [],
    hasNext: false,
    totalPage: 0,
    totalCount: 0,
    currentCount: 0,
  } satisfies AlertHistoryPage),
  getPushNotificationRecipientCountAPI: vi.fn(),
  postPushNotificationAPI: vi.fn(),
}));
vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

// 날짜 선택기 자체가 아닌 발송 흐름을 검증한다.
vi.mock('@/shared/components', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/components')>()),
  DateTimePicker: ({
    onDateSelect,
    onTimeChange,
    disabled,
  }: ComponentProps<
    (typeof import('@/shared/components'))['DateTimePicker']
  >) => (
    <button
      disabled={disabled}
      onClick={() => {
        onDateSelect(new Date(2099, 0, 1));
        onTimeChange('09:30');
      }}
    >
      예약 일시 선택
    </button>
  ),
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(postPushNotificationAPI).mockResolvedValue(undefined);
  vi.mocked(getPushNotificationRecipientCountAPI).mockImplementation(
    async ({ isMarketing, major }) => (major ? 0 : isMarketing ? 2007 : 2210)
  );
});
afterEach(() => vi.useRealTimers());

async function prepareScheduledNotification() {
  const user = userEvent.setup();
  renderPage();
  await user.click(screen.getByRole('radio', { name: '일부 회원에게 발송' }));
  fireEvent.change(screen.getByLabelText(/알림명/), {
    target: { value: '예약 안내' },
  });
  fireEvent.change(screen.getByLabelText(/알림 제목/), {
    target: { value: '공지' },
  });
  fireEvent.change(screen.getByLabelText(/알림 내용/), {
    target: { value: '안내 내용' },
  });
  await user.click(screen.getByRole('button', { name: '전공' }));
  await user.type(screen.getByLabelText('전공 목록 검색'), '수학');
  await user.click(screen.getByRole('button', { name: '수학' }));
  fireEvent.change(screen.getByLabelText('광고 식별자'), {
    target: { value: ' ad_202606_wellage ' },
  });
  await user.click(screen.getByRole('radio', { name: '예약 발송' }));
  await user.click(screen.getByRole('button', { name: '예약 일시 선택' }));
  await user.click(screen.getByRole('button', { name: '예약 내용 확인' }));
  return user;
}

test('예약 조건을 확인 모달에 표시하고 확인 후 API로 전송한다', async () => {
  const user = await prepareScheduledNotification();
  vi.mocked(getPushNotificationHistoryAPI).mockResolvedValueOnce({
    data: [
      {
        id: 1,
        templateId: 1,
        name: '예약 안내',
        targetType: 'FILTERED',
        contentType: 'AD',
        scheduledAt: '2099-01-01T09:30:00',
        status: 'SCHEDULED',
        createdAt: '2026-12-27T10:00:00',
      },
    ],
    hasNext: false,
    totalPage: 1,
    totalCount: 1,
    currentCount: 1,
  });
  expect(screen.getByText('2099-01-01 09:30 (서울 시간)')).toBeInTheDocument();
  expect(screen.getByText('일부 회원 (전공: 수학)')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: '예약 발송' }));
  await waitFor(() =>
    expect(toast.success).toHaveBeenCalledWith('푸시 알림 예약이 완료되었어요.')
  );
  await waitFor(() =>
    expect(getPushNotificationHistoryAPI).toHaveBeenCalledTimes(2)
  );
  expect(
    await screen.findByRole('row', { name: /예약 안내.*광고성/ })
  ).toBeInTheDocument();
  expect(postPushNotificationAPI).toHaveBeenCalledExactlyOnceWith({
    name: '예약 안내',
    title: '공지',
    body: '안내 내용',
    url: '/',
    isExternal: false,
    isMarketing: true,
    targetType: 'FILTERED',
    major: '수학',
    adId: 'ad_202606_wellage',
    scheduledAt: '2099-01-01T09:30',
  });
  expect(screen.getByLabelText(/알림명/)).toHaveValue('');
});

test('관리자 테스트 예약 성공 후에도 내용과 예약 일시를 유지한다', async () => {
  const user = await prepareScheduledNotification();
  await user.click(screen.getByRole('button', { name: '취소' }));
  await user.click(screen.getByRole('radio', { name: /관리자에게만/ }));
  await user.click(screen.getByRole('button', { name: '예약 내용 확인' }));
  await user.click(screen.getByRole('button', { name: '예약 발송' }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  );
  expect(postPushNotificationAPI).toHaveBeenCalledWith(
    expect.objectContaining({
      targetType: 'TEST',
      scheduledAt: '2099-01-01T09:30',
    })
  );
  expect(screen.getByLabelText(/알림명/)).toHaveValue('예약 안내');
  expect(screen.getByRole('radio', { name: '예약 발송' })).toBeChecked();
  await user.click(screen.getByRole('button', { name: '예약 내용 확인' }));
  expect(screen.getByText('2099-01-01 09:30 (서울 시간)')).toBeInTheDocument();
});

test('서버가 발송 대상 없음 오류를 반환하면 메시지를 표시하고 입력을 보존한다', async () => {
  vi.mocked(postPushNotificationAPI).mockRejectedValue({
    isAxiosError: true,
    response: {
      data: { code: '2802', message: '발송 대상자가 존재하지 않습니다.' },
    },
  });
  const user = await prepareScheduledNotification();
  await user.click(screen.getByRole('button', { name: '예약 발송' }));
  await waitFor(() =>
    expect(toast.error).toHaveBeenCalledWith('발송 대상자가 존재하지 않습니다.')
  );
  expect(toast.success).not.toHaveBeenCalled();
  expect(screen.getByLabelText(/알림명/)).toHaveValue('예약 안내');
});

test('확인 모달을 연 뒤 예약 시간이 지나면 요청하지 않는다', async () => {
  await prepareScheduledNotification();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2099-01-01T09:31:00+09:00'));
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: '예약 발송' }));
  });
  expect(postPushNotificationAPI).not.toHaveBeenCalled();
  expect(toast.info).toHaveBeenCalledWith(
    '예약 일시는 서울 시간 기준 현재 일시 이후로 선택해 주세요.'
  );
});

test('선택한 전공·학번을 요약과 확인 모달에 표시하고 같은 값으로 전송한다', async () => {
  const user = await prepareScheduledNotification();
  await user.click(screen.getByRole('button', { name: '취소' }));
  await user.click(screen.getByRole('button', { name: '학번' }));
  await user.type(screen.getByLabelText('학번 목록 검색'), '06');
  await user.click(screen.getByRole('button', { name: '06학번' }));
  expect(screen.getByText('수학 · 06학번')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: '예약 내용 확인' }));
  expect(
    screen.getByText('일부 회원 (전공: 수학 / 학번: 06)')
  ).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: '예약 발송' }));
  await waitFor(() =>
    expect(postPushNotificationAPI).toHaveBeenCalledWith(
      expect.objectContaining({ major: '수학', studentNumberPrefix: '06' })
    )
  );
});

test('전체 전공·전체 학번으로 되돌리면 조건이 해제되어 대상 없는 발송을 막는다', async () => {
  const user = await prepareScheduledNotification();
  await user.click(screen.getByRole('button', { name: '취소' }));
  await user.click(screen.getByRole('button', { name: '학번' }));
  await user.click(screen.getByRole('button', { name: '26학번' }));
  await user.click(screen.getByRole('button', { name: '전공' }));
  await user.click(screen.getByRole('button', { name: '전체 전공' }));
  await user.click(screen.getByRole('button', { name: '학번' }));
  await user.click(screen.getByRole('button', { name: '전체 학번' }));
  expect(
    screen.getByText(/조건을 하나 이상 입력해 주세요/)
  ).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: '예약 내용 확인' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(postPushNotificationAPI).not.toHaveBeenCalled();
  expect(toast.info).toHaveBeenCalledWith(
    '발송 대상 조건을 하나 이상 입력해 주세요.'
  );
});

test('발송 대상과 메시지 유형을 바꾸면 그 조건의 예상 인원을 표시한다', async () => {
  const user = userEvent.setup();
  renderPage();

  expect(getPushNotificationRecipientCountAPI).not.toHaveBeenCalled();
  await user.click(
    screen.getByRole('radio', { name: '푸시 알림 허용 회원 전체에게 발송' })
  );
  expect(await screen.findByText('예상 발송 대상 2,007명')).toBeInTheDocument();
  expect(screen.getByText('광고성 기준')).toBeInTheDocument();
  expect(screen.queryByText('선택한 조건')).not.toBeInTheDocument();

  await user.click(screen.getByRole('radio', { name: '정보성' }));
  expect(await screen.findByText('예상 발송 대상 2,210명')).toBeInTheDocument();
  expect(screen.getByText('정보성 기준')).toBeInTheDocument();

  await user.click(screen.getByRole('radio', { name: '일부 회원에게 발송' }));
  expect(screen.queryByText(/예상 발송 대상/)).not.toBeInTheDocument();
  expect(screen.getByText('전체', { selector: 'strong' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: '전공' }));
  await user.type(screen.getByLabelText('전공 목록 검색'), '수학');
  await user.click(screen.getByRole('button', { name: '수학' }));
  expect(await screen.findByText('예상 발송 대상 0명')).toBeInTheDocument();
  expect(screen.getByText('선택한 조건')).toBeInTheDocument();
  expect(screen.getByText('수학', { selector: 'strong' })).toBeInTheDocument();
  expect(getPushNotificationRecipientCountAPI).toHaveBeenLastCalledWith(
    { isMarketing: false, major: '수학' },
    expect.any(AbortSignal)
  );

  await user.click(
    screen.getByRole('radio', { name: '관리자에게만 테스트 발송' })
  );
  expect(screen.queryByText(/예상 발송 대상/)).not.toBeInTheDocument();
});
