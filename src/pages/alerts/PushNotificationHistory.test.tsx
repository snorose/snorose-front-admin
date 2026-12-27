import { MemoryRouter } from 'react-router-dom';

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

import type { AlertHistoryItem, AlertHistoryPage } from '@/shared/types';

import {
  cancelPushNotificationAPI,
  getMemberIdByNickname,
  getPushNotificationHistoryAPI,
  getUserDetailAPI,
  patchPushNotificationAPI,
} from '@/apis';

import PushNotificationPage from './PushNotificationPage';

vi.mock('@/apis', () => ({
  cancelPushNotificationAPI: vi.fn(),
  getMemberIdByNickname: vi.fn(),
  getPushNotificationHistoryAPI: vi.fn(),
  getUserDetailAPI: vi.fn(),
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

function historyPage(
  data: AlertHistoryItem[],
  pagination: Partial<AlertHistoryPage> = {}
): AlertHistoryPage {
  return {
    data,
    hasNext: false,
    totalPage: 1,
    totalCount: data.length,
    currentCount: data.length,
    ...pagination,
  };
}

function renderHistory(
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
) {
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <PushNotificationPage />
      </MemoryRouter>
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
    .mockResolvedValueOnce(historyPage([reservation, sent]))
    .mockResolvedValue(
      historyPage([{ ...reservation, status: 'CANCELED' }, sent])
    );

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
  vi.mocked(getPushNotificationHistoryAPI).mockResolvedValue(
    historyPage([reservation])
  );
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
    .mockResolvedValueOnce(historyPage([reservation]))
    .mockRejectedValueOnce(new Error('목록 조회 실패'))
    .mockResolvedValueOnce(
      historyPage([{ ...reservation, status: 'CANCELED' }])
    );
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
  let finishRefresh!: (page: AlertHistoryPage) => void;
  vi.mocked(getPushNotificationHistoryAPI)
    .mockResolvedValueOnce(historyPage([reservation]))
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
  finishRefresh(historyPage([reservation]));
  await refresh;
});

test('서버의 전체 건수를 표시하고 선택한 페이지의 이력을 조회한다', async () => {
  vi.mocked(getPushNotificationHistoryAPI)
    .mockResolvedValueOnce(
      historyPage([reservation], {
        hasNext: true,
        totalPage: 2,
        totalCount: 11,
      })
    )
    .mockResolvedValueOnce(
      historyPage([{ ...reservation, id: 1, name: '이전 안내' }], {
        totalPage: 2,
        totalCount: 11,
      })
    );

  const user = renderHistory();
  const history = within(
    screen.getByRole('region', { name: '푸시 알림 발송 이력' })
  );
  const secondPage = await history.findByRole('link', { name: '2' });
  expect(history.getByRole('status')).toHaveTextContent(/총\s*11\s*건/);

  await user.click(secondPage);
  expect(
    await history.findByRole('cell', { name: '이전 안내' })
  ).toBeInTheDocument();
  expect(
    history.queryByRole('cell', { name: '예약 안내' })
  ).not.toBeInTheDocument();
  expect(history.getByRole('link', { name: '2' })).toHaveAttribute(
    'aria-current',
    'page'
  );
  expect(getPushNotificationHistoryAPI).toHaveBeenNthCalledWith(
    1,
    1,
    expect.any(AbortSignal)
  );
  expect(getPushNotificationHistoryAPI).toHaveBeenNthCalledWith(
    2,
    2,
    expect.any(AbortSignal)
  );
});

test('발송 이력에서 정보성, 광고성, 유형 미제공을 구분한다', async () => {
  vi.mocked(getPushNotificationHistoryAPI).mockResolvedValue(
    historyPage([
      { ...reservation, id: 1, name: '정보성 안내', contentType: 'INTERNAL' },
      { ...reservation, id: 2, name: '광고성 안내', contentType: 'AD' },
      reservation,
    ])
  );

  renderHistory();
  const table = within(screen.getByRole('table'));
  expect(
    table.getByRole('columnheader', { name: '메시지 유형' })
  ).toBeInTheDocument();
  expect(
    within(await table.findByRole('row', { name: /정보성 안내/ })).getByRole(
      'cell',
      { name: '정보성' }
    )
  ).toBeInTheDocument();
  expect(
    within(table.getByRole('row', { name: /광고성 안내/ })).getByRole('cell', {
      name: '광고성',
    })
  ).toBeInTheDocument();
  expect(
    within(table.getByRole('row', { name: /예약 안내/ })).getByRole('cell', {
      name: '—',
    })
  ).toBeInTheDocument();
});

test('요청 관리자 닉네임의 퀵 메뉴에서 회원 정보를 조회한다', async () => {
  vi.mocked(getPushNotificationHistoryAPI).mockResolvedValue(
    historyPage([{ ...reservation, adminUserNickname: '운영리자' }])
  );
  vi.mocked(getMemberIdByNickname).mockResolvedValue('encrypted-admin');
  vi.mocked(getUserDetailAPI).mockResolvedValue({
    encryptedUserId: 'encrypted-admin',
    loginId: 'admin',
    userName: '관리자',
    email: 'admin@example.com',
    nickname: '운영리자',
    userRoleId: 4,
    studentNumber: '20260000',
    major: '컴퓨터과학',
    birthday: '2000-01-01',
    pointBalance: 10,
    createdAt: '2026-11-22T00:00:00',
    authenticatedAt: null,
    totalWarningCount: 0,
    isBlacklist: false,
    blacklistStartDate: null,
    blacklistEndDate: null,
  });

  const user = renderHistory();
  await user.click(await screen.findByRole('button', { name: '운영리자' }));
  expect(getMemberIdByNickname).not.toHaveBeenCalled();
  expect(
    screen.getByRole('menuitem', { name: '아이디 복사' })
  ).toBeInTheDocument();

  await user.click(screen.getByRole('menuitem', { name: '회원 정보' }));
  expect(getMemberIdByNickname).toHaveBeenCalledExactlyOnceWith('운영리자');
  const dialog = await screen.findByRole('dialog', { name: '회원 정보' });
  expect(within(dialog).getByText('운영리자')).toBeInTheDocument();
  expect(getUserDetailAPI).toHaveBeenCalledExactlyOnceWith('encrypted-admin');
});

test('발송 이력의 검색어를 입력하고 필터 선택지를 고를 수 있다', async () => {
  vi.mocked(getPushNotificationHistoryAPI).mockResolvedValue(historyPage([]));
  const user = renderHistory();

  HTMLElement.prototype.scrollIntoView = () => undefined;
  const search = screen.getByRole('searchbox', { name: '발송 이력 검색' });
  await user.type(search, '공지');
  expect(search).toHaveValue('공지');

  const filters = [
    { label: '전체 상태', option: '일부 실패' },
    { label: '전체 발송 대상', option: '일부 회원' },
    { label: '전체 메시지 유형', option: '광고성' },
  ];

  for (const { label, option } of filters) {
    const trigger = screen.getByRole('combobox', { name: label });
    trigger.focus();
    await user.keyboard('{Enter}');
    if (label === '전체 상태') {
      const options = screen.getAllByRole('option');
      expect(options.map((item) => item.textContent)).toEqual([
        '예약',
        '예약 취소',
        '발송 중',
        '성공',
        '실패',
        '일부 실패',
      ]);
      for (const item of options) {
        expect(item.querySelector('[data-slot=badge]')).toBeInTheDocument();
      }
    }
    await user.click(screen.getByRole('option', { name: option }));
    expect(trigger).toHaveTextContent(option);
  }
  const adminFilter = screen.getByRole('button', { name: '요청 관리자' });
  await user.click(adminFilter);
  const adminDropdown = within(
    screen.getByRole('dialog', { name: '요청 관리자 선택' })
  );
  expect(
    adminDropdown.getAllByRole('button', { name: /^admin\d+$/ })
  ).toHaveLength(10);
  await user.type(
    adminDropdown.getByRole('textbox', { name: '요청 관리자 목록 검색' }),
    'admin10'
  );
  expect(
    adminDropdown.queryByRole('button', { name: 'admin1' })
  ).not.toBeInTheDocument();
  await user.click(adminDropdown.getByRole('button', { name: 'admin10' }));
  expect(adminFilter).toHaveTextContent('admin10');

  await user.click(screen.getByRole('button', { name: '검색 조건 초기화' }));
  expect(search).toHaveValue('');
  for (const { label } of filters) {
    expect(screen.getByRole('combobox', { name: label })).toHaveTextContent(
      label
    );
  }
  expect(adminFilter).toHaveTextContent('요청 관리자 · 전체');
});

test('필터는 즉시 적용하고 검색어는 검색을 제출할 때 적용한다', async () => {
  const first = {
    ...reservation,
    name: '예약 공지',
    contentType: 'INTERNAL',
  } as const;
  const second = {
    ...reservation,
    id: 8,
    name: '예약 이벤트',
    contentType: 'AD',
  } as const;
  vi.mocked(getPushNotificationHistoryAPI).mockImplementation(async (page) =>
    page === 1
      ? historyPage([first], { hasNext: true, totalPage: 2, totalCount: 2 })
      : historyPage([second], { totalPage: 2, totalCount: 2 })
  );
  HTMLElement.prototype.scrollIntoView = () => undefined;
  const user = renderHistory();
  const search = screen.getByRole('searchbox', { name: '발송 이력 검색' });
  const table = within(screen.getByRole('table'));
  expect(
    await table.findByRole('cell', { name: '예약 공지' })
  ).toBeInTheDocument();

  await user.type(search, '찾을 수 없는 검색어');
  const type = screen.getByRole('combobox', { name: '전체 메시지 유형' });
  type.focus();
  await user.keyboard('{Enter}');
  await user.click(screen.getByRole('option', { name: '광고성' }));
  expect(
    await table.findByRole('cell', { name: '예약 이벤트' })
  ).toBeInTheDocument();
  expect(
    table.queryByRole('cell', { name: '예약 공지' })
  ).not.toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: '검색' }));
  expect(
    table.getByText('검색 조건에 맞는 발송 이력이 없어요.')
  ).toBeInTheDocument();
  await user.clear(search);
  await user.type(search, '이벤트{Enter}');
  expect(table.getByRole('cell', { name: '예약 이벤트' })).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: '검색 조건 초기화' }));
  expect(
    await table.findByRole('cell', { name: '예약 공지' })
  ).toBeInTheDocument();
  expect(search).toHaveValue('');
});
