import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';

import type { AlertHistoryItem } from '@/shared/types';

import {
  cancelPushNotificationAPI,
  getPushNotificationHistoryAPI,
  patchPushNotificationAPI,
} from '@/apis';

import PushNotificationPage from './PushNotificationPage';

vi.mock('@/apis', () => ({
  cancelPushNotificationAPI: vi.fn(),
  getPushNotificationHistoryAPI: vi.fn(),
  getPushNotificationRecipientCountAPI: vi.fn().mockResolvedValue(2007),
  patchPushNotificationAPI: vi.fn(),
}));

const reservation: AlertHistoryItem = {
  id: 7,
  templateId: 42,
  name: '예약 안내',
  targetType: 'ALL',
  scheduledAt: '2099-01-01T14:25:00',
  status: 'SCHEDULED',
  adminUserId: 'admin',
  createdAt: '2026-12-15T10:00:00.000001',
};

function renderHistory(
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
) {
  render(
    <QueryClientProvider client={queryClient}>
      <PushNotificationPage />
    </QueryClientProvider>
  );
  return userEvent.setup();
}

beforeEach(() => {
  vi.resetAllMocks();
});

test('예약 행에서만 관리 버튼을 표시하고 확인 후 이력 ID로 취소한다', async () => {
  const sent: AlertHistoryItem = {
    ...reservation,
    id: 8,
    name: '발송 완료 안내',
    status: 'SUCCEEDED',
  };
  vi.mocked(getPushNotificationHistoryAPI)
    .mockResolvedValueOnce([reservation, sent])
    .mockResolvedValue([{ ...reservation, status: 'CANCELED' }, sent]);

  const user = renderHistory();
  const menuButton = await screen.findByRole('button', {
    name: '예약 안내 예약 관리 메뉴 열기',
  });
  expect(
    screen.getByRole('heading', { name: '푸시 알림 발송' })
  ).toBeInTheDocument();
  expect(
    screen.getByRole('region', { name: '푸시 알림 발송 이력' })
  ).toContainElement(screen.getByRole('table'));
  const sentRow = screen.getByRole('row', { name: /발송 완료 안내/ });
  expect(within(sentRow).getAllByRole('cell').at(-1)).toBeEmptyDOMElement();
  await user.click(menuButton);
  await user.click(await screen.findByRole('menuitem', { name: '예약 취소' }));
  expect(cancelPushNotificationAPI).not.toHaveBeenCalled();
  await user.click(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: '예약 취소',
    })
  );
  await waitFor(() =>
    expect(cancelPushNotificationAPI).toHaveBeenCalledExactlyOnceWith(7)
  );
  expect(
    await screen.findByText('예약 취소', { selector: '[data-slot=badge]' })
  ).toBeInTheDocument();
  const canceledRow = screen.getByRole('row', { name: /예약 취소.*예약 안내/ });
  expect(within(canceledRow).getAllByRole('cell').at(-1)).toBeEmptyDOMElement();
});

test('예약을 즉시 발송으로 수정할 때 확인 후 scheduledAt을 null로 전달한다', async () => {
  vi.mocked(getPushNotificationHistoryAPI).mockResolvedValue([reservation]);
  const user = renderHistory();
  await user.click(
    await screen.findByRole('button', { name: '예약 안내 예약 관리 메뉴 열기' })
  );
  await user.click(await screen.findByRole('menuitem', { name: '수정' }));
  const editForm = within(
    await screen.findByRole('dialog', { name: '푸시 알림 예약 수정' })
  );
  expect(screen.getByRole('table', { hidden: true })).toBeInTheDocument();
  expect(editForm.getByLabelText(/알림명/)).toHaveValue('예약 안내');
  expect(
    editForm.getByRole('radio', { name: '푸시 알림 허용 회원 전체에게 발송' })
  ).toBeChecked();
  fireEvent.change(editForm.getByLabelText(/알림 제목/), {
    target: { value: '공지' },
  });
  fireEvent.change(editForm.getByLabelText(/알림 내용/), {
    target: { value: '안내 내용' },
  });
  await user.click(editForm.getByRole('radio', { name: '정보성' }));
  await user.click(editForm.getByRole('radio', { name: '즉시 발송' }));
  await user.click(editForm.getByRole('button', { name: '수정 내용 확인' }));
  expect(patchPushNotificationAPI).not.toHaveBeenCalled();
  await user.click(
    within(
      screen.getByRole('dialog', { name: '알림 예약 수정 확인' })
    ).getByRole('button', { name: '즉시 발송' })
  );
  await waitFor(() => {
    expect(patchPushNotificationAPI).toHaveBeenCalledExactlyOnceWith(7, {
      name: '예약 안내',
      title: '공지',
      body: '안내 내용',
      targetType: 'ALL',
      isMarketing: false,
      isExternal: false,
      url: '/',
      scheduledAt: null,
    });
  });
});

test('새로고침에 실패해도 직전에 조회한 이력을 표시하고 다시 조회할 수 있다', async () => {
  vi.mocked(getPushNotificationHistoryAPI)
    .mockResolvedValueOnce([reservation])
    .mockRejectedValueOnce(new Error('목록 조회 실패'))
    .mockResolvedValueOnce([{ ...reservation, status: 'CANCELED' }]);
  const user = renderHistory();
  const table = within(screen.getByRole('table'));

  expect(
    await table.findByRole('cell', { name: '예약 안내' })
  ).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: '새로고침' }));
  expect(await table.findByRole('alert')).toHaveTextContent('목록 조회 실패');
  expect(table.getByRole('cell', { name: '예약 안내' })).toBeInTheDocument();
  expect(
    table.getByRole('button', { name: '예약 안내 예약 관리 메뉴 열기' })
  ).toBeDisabled();

  await user.click(screen.getByRole('button', { name: '새로고침' }));
  expect(
    await table.findByText('예약 취소', { selector: '[data-slot=badge]' })
  ).toBeInTheDocument();
  expect(table.queryByRole('alert')).not.toBeInTheDocument();
});

test('메뉴를 연 상태에서 재조회가 시작되면 수정과 취소를 선택할 수 없다', async () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  let finishRefresh!: (items: AlertHistoryItem[]) => void;
  vi.mocked(getPushNotificationHistoryAPI)
    .mockResolvedValueOnce([reservation])
    .mockReturnValueOnce(
      new Promise((resolve) => {
        finishRefresh = resolve;
      })
    );

  const user = renderHistory(queryClient);
  const menuButton = await screen.findByRole('button', {
    name: '예약 안내 예약 관리 메뉴 열기',
  });
  await user.click(menuButton);
  const menu = screen.getByRole('menu');
  const editItem = within(menu).getByRole('menuitem', { name: '수정' });
  const cancelItem = within(menu).getByRole('menuitem', { name: '예약 취소' });

  expect(editItem).not.toHaveAttribute('data-disabled');
  expect(cancelItem).not.toHaveAttribute('data-disabled');

  const refresh = queryClient.refetchQueries();
  await waitFor(() => {
    expect(editItem).toHaveAttribute('data-disabled');
    expect(cancelItem).toHaveAttribute('data-disabled');
  });
  finishRefresh([reservation]);
  await refresh;
});
