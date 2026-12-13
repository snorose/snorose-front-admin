import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from 'vitest';

import type { PushNotification } from '@/shared/types';

import { postPushNotificationAPI } from '@/apis';

import PushNotificationPage from './PushNotificationPage';

vi.mock('@/apis', () => ({
  getPushNotificationRecipientCountAPI: vi.fn(),
  postPushNotificationAPI: vi.fn(),
}));

vi.mock('sonner', () => ({
  toast: {
    info: vi.fn(),
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('@/domains/Alerts/components', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/domains/Alerts/components')>()),
  PushNotificationConfirmModal: ({
    isOpen,
    isLoading,
    onClose,
    onConfirm,
    data,
    scheduledAt,
  }: {
    isOpen: boolean;
    isLoading: boolean;
    onClose: () => void;
    onConfirm: () => void;
    data: PushNotification;
    scheduledAt?: string;
  }) => {
    if (!isOpen) return null;
    return (
      <div data-testid='confirm-modal'>
        <div>푸시 알림 전송 확인</div>
        <div>알림명: {data.name}</div>
        <div>알림 제목: {data.title}</div>
        <div>알림 내용: {data.body}</div>
        <div data-testid='modal-url'>URL: {data.url}</div>
        <button disabled={isLoading} onClick={onClose}>
          취소
        </button>
        <button disabled={isLoading} onClick={onConfirm}>
          {isLoading ? '발송 중...' : scheduledAt ? '예약 발송' : '즉시 발송'}
        </button>
      </div>
    );
  },
}));

describe('PushNotificationPage', () => {
  beforeAll(() => {
    HTMLElement.prototype.scrollIntoView = () => undefined;
  });
  beforeEach(() => {
    vi.clearAllMocks();
  });
  afterEach(() => vi.useRealTimers());

  test.each([
    { now: '07:01', firstHour: '08', previousDay: 14, selectedDay: 15 },
    { now: '23:56', firstHour: '24', previousDay: 14, selectedDay: 15 },
    { now: '00:01', firstHour: '08', previousDay: 15, selectedDay: 16 },
  ])(
    '서울 시간 $now에 가장 이른 예약 일시를 선택할 수 있다',
    async ({ now, firstHour, previousDay, selectedDay }) => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(`2030-01-${selectedDay}T${now}:00+09:00`));
      const user = userEvent.setup();
      render(<PushNotificationPage />);

      await user.click(screen.getByRole('radio', { name: '예약 발송' }));
      const date = screen.getByRole('button', { name: '예약 발송 일시' });
      await user.click(date);
      expect(
        screen.getByRole('button', {
          name: new RegExp(`2030년 1월 ${previousDay}일`),
        })
      ).toBeDisabled();
      await user.click(
        screen.getByRole('button', {
          name: new RegExp(`2030년 1월 ${selectedDay}일`),
        })
      );
      expect(date).toHaveTextContent(`2030-01-${selectedDay}`);

      const hour = screen.getByRole('combobox', { name: '예약 발송 일시 시' });
      expect(hour).toHaveTextContent(`${firstHour}시`);
      expect(
        screen.getByRole('combobox', { name: '예약 발송 일시 분' })
      ).toHaveTextContent('00분');
      hour.focus();
      await user.keyboard('{Enter}');
      expect(
        screen.getByRole('option', { name: `${firstHour}시` })
      ).not.toHaveAttribute('aria-disabled', 'true');
      if (firstHour === '24') {
        expect(screen.getByRole('option', { name: '23시' })).toHaveAttribute(
          'aria-disabled',
          'true'
        );
      }
    }
  );

  test('일부 회원 발송은 조건을 확인하고 API에 전송한다', async () => {
    const user = userEvent.setup();
    render(<PushNotificationPage />);

    await user.click(screen.getByRole('radio', { name: '일부 회원에게 발송' }));
    expect(
      screen.queryByRole('button', { name: '전체 발송 인원 조회' })
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '발송 내용 확인' }));
    expect(toast.info).toHaveBeenCalledWith(
      '발송 대상 조건을 하나 이상 입력해 주세요.'
    );

    await user.type(screen.getByLabelText(/알림명/), '대상 확인');
    await user.type(screen.getByLabelText(/알림 제목/), '안내');
    await user.type(screen.getByLabelText(/알림 내용/), '공지 내용');
    await user.click(screen.getByRole('button', { name: '전공' }));
    await user.type(screen.getByLabelText('전공 목록 검색'), '수학');
    await user.click(screen.getByRole('button', { name: '수학' }));
    await user.click(screen.getByRole('button', { name: '발송 내용 확인' }));
    expect(screen.getByTestId('confirm-modal')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '즉시 발송' }));
    await waitFor(() => {
      expect(postPushNotificationAPI).toHaveBeenCalledWith(
        expect.objectContaining({ targetType: 'FILTERED', major: '수학' })
      );
      expect(screen.queryByTestId('confirm-modal')).not.toBeInTheDocument();
    });
    expect(screen.getByRole('radio', { name: /관리자에게만/ })).toBeChecked();
    expect(screen.queryByLabelText('전공')).not.toBeInTheDocument();
  });

  test('페이지가 정상적으로 렌더링된다', () => {
    render(<PushNotificationPage />);

    expect(screen.getByText('푸시 알림 전송')).toBeInTheDocument();
    expect(
      screen.getByText('푸시 알림을 허용한 회원을 대상으로 전송할 수 있어요.')
    ).toBeInTheDocument();
    expect(screen.getByText('필수 정보')).toBeInTheDocument();
    expect(screen.getByText('발송 옵션')).toBeInTheDocument();
  });

  test('모든 입력 필드가 렌더링된다', () => {
    render(<PushNotificationPage />);

    expect(screen.getByLabelText(/알림명/)).toBeInTheDocument();
    expect(screen.getByLabelText(/알림 제목/)).toBeInTheDocument();
    expect(screen.getByLabelText(/알림 내용/)).toBeInTheDocument();
    expect(
      screen.getByLabelText(/알림 클릭 시 연결되는 주소/)
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/스노로즈 내부 URL/)).toBeInTheDocument();
    expect(screen.getByLabelText(/외부 URL/)).toBeInTheDocument();
    expect(screen.getByText(/메시지 유형/)).toBeInTheDocument();
    expect(screen.getByText(/발송 대상/)).toBeInTheDocument();
  });

  test('알림명 입력란에 값을 입력할 수 있다', async () => {
    const user = userEvent.setup();
    render(<PushNotificationPage />);

    const nameInput = screen.getByLabelText(/알림명/);
    await user.type(nameInput, '테스트 알림');

    expect(nameInput).toHaveValue('테스트 알림');
  });

  test('알림 제목 입력란에 값을 입력할 수 있다', async () => {
    const user = userEvent.setup();
    render(<PushNotificationPage />);

    const titleInput = screen.getByLabelText(/알림 제목/);
    await user.type(titleInput, '테스트 제목');

    expect(titleInput).toHaveValue('테스트 제목');
  });

  test('알림 내용 입력란에 값을 입력할 수 있다', async () => {
    const user = userEvent.setup();
    render(<PushNotificationPage />);

    const bodyInput = screen.getByLabelText(/알림 내용/);
    await user.type(bodyInput, '테스트 내용');

    expect(bodyInput).toHaveValue('테스트 내용');
  });

  test('URL 입력란에 값을 입력할 수 있다', async () => {
    const user = userEvent.setup();
    render(<PushNotificationPage />);

    const urlInput = screen.getByLabelText(/알림 클릭 시 연결되는 주소/);
    await user.clear(urlInput);
    await user.type(urlInput, '/test/path');

    expect(urlInput).toHaveValue('/test/path');
  });

  test('내부 URL인데 슬래시로 시작하지 않으면 알림 전송 시 토스트가 표시된다', async () => {
    const user = userEvent.setup();
    render(<PushNotificationPage />);

    const nameInput = screen.getByLabelText(/알림명/);
    const titleInput = screen.getByLabelText(/알림 제목/);
    const bodyInput = screen.getByLabelText(/알림 내용/);
    const urlInput = screen.getByLabelText(/알림 클릭 시 연결되는 주소/);

    await user.type(nameInput, '테스트 알림');
    await user.type(titleInput, '테스트 제목');
    await user.type(bodyInput, '테스트 내용');
    await user.clear(urlInput);
    await user.type(urlInput, 'board/notice/post/123');

    const applyButton = screen.getByRole('button', { name: '발송 내용 확인' });
    await user.click(applyButton);

    expect(toast.info).toHaveBeenCalledWith(
      '스노로즈 내부 주소는 슬래시("/")로 시작해 주세요. (예: /board/notice/post/1863135)'
    );
    expect(screen.queryByTestId('confirm-modal')).not.toBeInTheDocument();
  });

  test('내부 URL(슬래시로 시작)를 입력하면 모달이 열린다', async () => {
    const user = userEvent.setup();
    render(<PushNotificationPage />);

    const nameInput = screen.getByLabelText(/알림명/);
    const titleInput = screen.getByLabelText(/알림 제목/);
    const bodyInput = screen.getByLabelText(/알림 내용/);
    const urlInput = screen.getByLabelText(/알림 클릭 시 연결되는 주소/);

    await user.type(nameInput, '테스트 알림');
    await user.type(titleInput, '테스트 제목');
    await user.type(bodyInput, '테스트 내용');
    await user.clear(urlInput);
    await user.type(urlInput, '/board/notice/post/123');

    const applyButton = screen.getByRole('button', { name: '발송 내용 확인' });
    await user.click(applyButton);

    expect(screen.getByTestId('confirm-modal')).toBeInTheDocument();
  });

  test('알림 제목 글자 수가 표시된다', async () => {
    const user = userEvent.setup();
    render(<PushNotificationPage />);

    const titleInput = screen.getByLabelText(/알림 제목/);
    expect(screen.getByText('0 / 21자')).toBeInTheDocument();

    await user.type(titleInput, '테스트');
    expect(screen.getByText('3 / 21자')).toBeInTheDocument();
  });

  test('알림 내용 글자 수가 표시된다', async () => {
    const user = userEvent.setup();
    render(<PushNotificationPage />);

    const bodyInput = screen.getByLabelText(/알림 내용/);
    expect(screen.getByText('0 / 100자')).toBeInTheDocument();

    await user.type(bodyInput, '테스트 내용입니다');
    expect(screen.getByText('9 / 100자')).toBeInTheDocument();
  });

  test('광고성 알림 여부 라디오 버튼을 선택할 수 있다', async () => {
    const user = userEvent.setup();
    render(<PushNotificationPage />);

    const marketingFalseRadio = screen.getByLabelText(/정보성/);
    await user.click(marketingFalseRadio);

    expect(marketingFalseRadio).toBeChecked();
  });

  test('테스트 발송 여부 라디오 버튼을 선택할 수 있다', async () => {
    const user = userEvent.setup();
    render(<PushNotificationPage />);

    const testFalseRadio =
      screen.getByLabelText(/푸시 알림 허용 회원 전체에게 발송/);
    await user.click(testFalseRadio);

    expect(testFalseRadio).toBeChecked();
  });

  test('초기화 버튼을 클릭하면 모든 입력값이 초기화된다', async () => {
    const user = userEvent.setup();
    render(<PushNotificationPage />);

    const nameInput = screen.getByLabelText(/알림명/);
    const titleInput = screen.getByLabelText(/알림 제목/);
    const bodyInput = screen.getByLabelText(/알림 내용/);

    await user.type(nameInput, '테스트 알림');
    await user.type(titleInput, '테스트 제목');
    await user.type(bodyInput, '테스트 내용');

    const resetButton = screen.getByRole('button', { name: '입력 초기화' });
    await user.click(resetButton);

    expect(nameInput).toHaveValue('');
    expect(titleInput).toHaveValue('');
    expect(bodyInput).toHaveValue('');
  });

  test('필수 항목이 비어있을 때 알림 전송 버튼 클릭 시 토스트가 표시된다', async () => {
    const user = userEvent.setup();
    render(<PushNotificationPage />);

    const applyButton = screen.getByRole('button', { name: '발송 내용 확인' });
    await user.click(applyButton);

    expect(toast.info).toHaveBeenCalledWith('모든 필수 항목을 입력해주세요.');
  });

  test.each([
    {
      description: '알림명이 비어있을 때',
      name: '',
      title: '테스트 제목',
      body: '테스트 내용',
    },
    {
      description: '알림 제목이 비어있을 때',
      name: '테스트 알림',
      title: '',
      body: '테스트 내용',
    },
    {
      description: '알림 내용이 비어있을 때',
      name: '테스트 알림',
      title: '테스트 제목',
      body: '',
    },
  ])(
    '$description 알림 전송 버튼 클릭 시 토스트가 표시된다',
    async ({ name, title, body }) => {
      const user = userEvent.setup();
      render(<PushNotificationPage />);

      const nameInput = screen.getByLabelText(/알림명/);
      const titleInput = screen.getByLabelText(/알림 제목/);
      const bodyInput = screen.getByLabelText(/알림 내용/);

      if (name) await user.type(nameInput, name);
      if (title) await user.type(titleInput, title);
      if (body) await user.type(bodyInput, body);

      const applyButton = screen.getByRole('button', {
        name: '발송 내용 확인',
      });
      await user.click(applyButton);

      expect(toast.info).toHaveBeenCalledWith('모든 필수 항목을 입력해주세요.');
    }
  );

  test('모든 필수 항목이 입력되어 있을 때 알림 전송 버튼 클릭 시 모달이 열린다', async () => {
    const user = userEvent.setup();
    render(<PushNotificationPage />);

    const nameInput = screen.getByLabelText(/알림명/);
    const titleInput = screen.getByLabelText(/알림 제목/);
    const bodyInput = screen.getByLabelText(/알림 내용/);

    await user.type(nameInput, '테스트 알림');
    await user.type(titleInput, '테스트 제목');
    await user.type(bodyInput, '테스트 내용');

    const applyButton = screen.getByRole('button', { name: '발송 내용 확인' });
    await user.click(applyButton);

    expect(screen.getByTestId('confirm-modal')).toBeInTheDocument();
    expect(screen.getByText('푸시 알림 전송 확인')).toBeInTheDocument();
  });

  test('모달에서 취소 버튼을 클릭하면 모달이 닫힌다', async () => {
    const user = userEvent.setup();
    render(<PushNotificationPage />);

    const nameInput = screen.getByLabelText(/알림명/);
    const titleInput = screen.getByLabelText(/알림 제목/);
    const bodyInput = screen.getByLabelText(/알림 내용/);

    await user.type(nameInput, '테스트 알림');
    await user.type(titleInput, '테스트 제목');
    await user.type(bodyInput, '테스트 내용');

    const applyButton = screen.getByRole('button', { name: '발송 내용 확인' });
    await user.click(applyButton);

    expect(screen.getByTestId('confirm-modal')).toBeInTheDocument();

    const cancelButton = screen.getByRole('button', { name: '취소' });
    await user.click(cancelButton);

    expect(screen.queryByTestId('confirm-modal')).not.toBeInTheDocument();
  });

  test('모달에서 확인 버튼을 클릭하면 API가 호출되고 성공 토스트가 표시된다', async () => {
    vi.mocked(postPushNotificationAPI).mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<PushNotificationPage />);

    const nameInput = screen.getByLabelText(/알림명/);
    const titleInput = screen.getByLabelText(/알림 제목/);
    const bodyInput = screen.getByLabelText(/알림 내용/);

    await user.type(nameInput, '테스트 알림');
    await user.type(titleInput, '테스트 제목');
    await user.type(bodyInput, '테스트 내용');

    const applyButton = screen.getByRole('button', { name: '발송 내용 확인' });
    await user.click(applyButton);

    const confirmButton = screen.getByRole('button', { name: '즉시 발송' });
    await user.click(confirmButton);

    await waitFor(() => {
      expect(postPushNotificationAPI).toHaveBeenCalledWith({
        name: '테스트 알림',
        title: '테스트 제목',
        body: '테스트 내용',
        url: '/',
        isMarketing: true,
        targetType: 'TEST',
        isExternal: false,
      });
    });

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(
        '푸시 알림 전송이 완료되었어요.'
      );
    });

    expect(screen.queryByTestId('confirm-modal')).not.toBeInTheDocument();
  });

  test.each(['TEST', 'ALL'] as const)(
    '%s 발송 성공 후 테스트 입력은 유지하고 전체 발송 입력은 초기화한다',
    async (targetType) => {
      vi.mocked(postPushNotificationAPI).mockResolvedValue(undefined);
      const user = userEvent.setup();
      render(<PushNotificationPage />);

      await user.type(screen.getByLabelText(/알림명/), '테스트 알림');
      await user.type(screen.getByLabelText(/알림 제목/), '테스트 제목');
      await user.type(screen.getByLabelText(/알림 내용/), '테스트 내용');
      await user.type(
        screen.getByLabelText(/알림 클릭 시 연결되는 주소/),
        '/board/notice/1'
      );
      await user.type(screen.getByLabelText('광고 식별자 (선택)'), 'ad_test');
      await user.click(screen.getByRole('radio', { name: /정보성/ }));
      if (targetType === 'ALL') {
        await user.click(screen.getByRole('radio', { name: /회원 전체에게/ }));
      }
      await user.click(screen.getByRole('button', { name: '발송 내용 확인' }));
      await user.click(screen.getByRole('button', { name: '즉시 발송' }));
      await waitFor(() =>
        expect(screen.queryByTestId('confirm-modal')).not.toBeInTheDocument()
      );

      const preserved = targetType === 'TEST';
      expect(screen.getByLabelText(/알림명/)).toHaveValue(
        preserved ? '테스트 알림' : ''
      );
      expect(screen.getByLabelText(/알림 제목/)).toHaveValue(
        preserved ? '테스트 제목' : ''
      );
      expect(screen.getByLabelText(/알림 내용/)).toHaveValue(
        preserved ? '테스트 내용' : ''
      );
      expect(screen.getByLabelText(/알림 클릭 시 연결되는 주소/)).toHaveValue(
        preserved ? '/board/notice/1' : ''
      );
      expect(screen.getByLabelText('광고 식별자 (선택)')).toHaveValue(
        preserved ? 'ad_test' : ''
      );
      expect(screen.getByRole('radio', { name: /관리자에게만/ })).toBeChecked();
      expect(
        screen.getByRole('radio', { name: preserved ? /정보성/ : /광고성/ })
      ).toBeChecked();

      if (preserved) {
        await user.click(screen.getByRole('radio', { name: /회원 전체에게/ }));
        await user.click(
          screen.getByRole('button', { name: '발송 내용 확인' })
        );
        await user.click(screen.getByRole('button', { name: '즉시 발송' }));
        await waitFor(() =>
          expect(postPushNotificationAPI).toHaveBeenLastCalledWith({
            name: '테스트 알림',
            title: '테스트 제목',
            body: '테스트 내용',
            url: '/board/notice/1',
            isExternal: false,
            isMarketing: false,
            targetType: 'ALL',
            adId: 'ad_test',
          })
        );
      }
    }
  );

  test('API 호출 실패 시 에러 토스트가 표시되고 모달이 닫힌다', async () => {
    const error = new Error('API Error');
    vi.mocked(postPushNotificationAPI).mockRejectedValue(error);
    const user = userEvent.setup();
    render(<PushNotificationPage />);

    const nameInput = screen.getByLabelText(/알림명/);
    const titleInput = screen.getByLabelText(/알림 제목/);
    const bodyInput = screen.getByLabelText(/알림 내용/);

    await user.type(nameInput, '테스트 알림');
    await user.type(titleInput, '테스트 제목');
    await user.type(bodyInput, '테스트 내용');

    const applyButton = screen.getByRole('button', { name: '발송 내용 확인' });
    await user.click(applyButton);

    const confirmButton = screen.getByRole('button', { name: '즉시 발송' });
    await user.click(confirmButton);

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('API Error');
    });

    expect(screen.queryByTestId('confirm-modal')).not.toBeInTheDocument();
  });

  test('모달에서 확인 버튼 클릭 시 올바른 데이터가 전달된다', async () => {
    vi.mocked(postPushNotificationAPI).mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<PushNotificationPage />);

    const nameInput = screen.getByLabelText(/알림명/);
    const titleInput = screen.getByLabelText(/알림 제목/);
    const bodyInput = screen.getByLabelText(/알림 내용/);
    const urlInput = screen.getByLabelText(/알림 클릭 시 연결되는 주소/);

    await user.type(nameInput, '리뉴얼 알림');
    await user.type(titleInput, '리뉴얼 제목');
    await user.type(bodyInput, '리뉴얼 내용');
    await user.clear(urlInput);
    await user.type(urlInput, '/board/notice/post/123');

    // 광고성 알림 여부를 정보성으로 변경
    const marketingFalseRadio = screen.getByLabelText(/정보성/);
    await user.click(marketingFalseRadio);

    // 테스트 발송 여부를 전체 회원 발송으로 변경
    const testFalseRadio =
      screen.getByLabelText(/푸시 알림 허용 회원 전체에게 발송/);
    await user.click(testFalseRadio);

    const applyButton = screen.getByRole('button', { name: '발송 내용 확인' });
    await user.click(applyButton);

    const confirmButton = screen.getByRole('button', { name: '즉시 발송' });
    await user.click(confirmButton);

    await waitFor(() => {
      expect(postPushNotificationAPI).toHaveBeenCalledWith({
        name: '리뉴얼 알림',
        title: '리뉴얼 제목',
        body: '리뉴얼 내용',
        url: '/board/notice/post/123',
        isMarketing: false,
        targetType: 'ALL',
        isExternal: false,
      });
    });
  });

  test('외부 URL 선택 후 확인하면 isExternal true로 전달된다', async () => {
    vi.mocked(postPushNotificationAPI).mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<PushNotificationPage />);

    const nameInput = screen.getByLabelText(/알림명/);
    const titleInput = screen.getByLabelText(/알림 제목/);
    const bodyInput = screen.getByLabelText(/알림 내용/);
    const urlInput = screen.getByLabelText(/알림 클릭 시 연결되는 주소/);

    await user.click(screen.getByLabelText(/외부 URL/));

    await user.type(nameInput, '리뉴얼 포인트 지급 안내');
    await user.type(titleInput, '리뉴얼 포인트');
    await user.type(bodyInput, '10포인트 지급 안내입니다.');
    await user.clear(urlInput);
    await user.type(urlInput, 'https://www.snorose.com/point/history');

    await user.click(screen.getByLabelText(/정보성/));
    await user.click(
      screen.getByLabelText(/푸시 알림 허용 회원 전체에게 발송/)
    );

    const applyButton = screen.getByRole('button', { name: '발송 내용 확인' });
    await user.click(applyButton);

    const confirmButton = screen.getByRole('button', { name: '즉시 발송' });
    await user.click(confirmButton);

    await waitFor(() => {
      expect(postPushNotificationAPI).toHaveBeenCalledWith({
        name: '리뉴얼 포인트 지급 안내',
        title: '리뉴얼 포인트',
        body: '10포인트 지급 안내입니다.',
        url: 'https://www.snorose.com/point/history',
        isMarketing: false,
        targetType: 'ALL',
        isExternal: true,
      });
    });
  });

  describe('예외 상황 및 엣지 케이스', () => {
    test.each([
      {
        description: '알림명에 공백만 입력한 경우',
        name: '   ',
        title: '테스트 제목',
        body: '테스트 내용',
      },
      {
        description: '알림 제목에 공백만 입력한 경우',
        name: '테스트 알림',
        title: '   ',
        body: '테스트 내용',
      },
      {
        description: '알림 내용에 공백만 입력한 경우',
        name: '테스트 알림',
        title: '테스트 제목',
        body: '   ',
      },
    ])(
      '$description 알림 전송이 되지 않아야 한다',
      async ({ name, title, body }) => {
        const user = userEvent.setup();
        render(<PushNotificationPage />);

        const nameInput = screen.getByLabelText(/알림명/);
        const titleInput = screen.getByLabelText(/알림 제목/);
        const bodyInput = screen.getByLabelText(/알림 내용/);

        await user.type(nameInput, name);
        await user.type(titleInput, title);
        await user.type(bodyInput, body);

        const applyButton = screen.getByRole('button', {
          name: '발송 내용 확인',
        });
        await user.click(applyButton);

        expect(toast.info).toHaveBeenCalledWith(
          '모든 필수 항목을 입력해주세요.'
        );
        expect(screen.queryByTestId('confirm-modal')).not.toBeInTheDocument();
      }
    );

    test('모든 필수 필드에 공백만 입력한 경우 알림 전송이 되지 않아야 한다', async () => {
      const user = userEvent.setup();
      render(<PushNotificationPage />);

      const nameInput = screen.getByLabelText(/알림명/);
      const titleInput = screen.getByLabelText(/알림 제목/);
      const bodyInput = screen.getByLabelText(/알림 내용/);

      await user.type(nameInput, '   ');
      await user.type(titleInput, '   ');
      await user.type(bodyInput, '   ');

      const applyButton = screen.getByRole('button', {
        name: '발송 내용 확인',
      });
      await user.click(applyButton);

      expect(toast.info).toHaveBeenCalledWith('모든 필수 항목을 입력해주세요.');
      expect(screen.queryByTestId('confirm-modal')).not.toBeInTheDocument();
    });

    test('알림명 앞뒤에 공백이 있어도 알림 전송이 가능해야 한다', async () => {
      const user = userEvent.setup();
      render(<PushNotificationPage />);

      const nameInput = screen.getByLabelText(/알림명/);
      const titleInput = screen.getByLabelText(/알림 제목/);
      const bodyInput = screen.getByLabelText(/알림 내용/);

      await user.type(nameInput, '  테스트 알림  ');
      await user.type(titleInput, '테스트 제목');
      await user.type(bodyInput, '테스트 내용');

      const applyButton = screen.getByRole('button', {
        name: '발송 내용 확인',
      });
      await user.click(applyButton);

      expect(screen.getByTestId('confirm-modal')).toBeInTheDocument();
    });

    test('알림 제목이 최대 길이(21자)를 초과하면 입력이 제한되어야 한다', async () => {
      const user = userEvent.setup();
      render(<PushNotificationPage />);

      const titleInput = screen.getByLabelText(/알림 제목/);
      const longText =
        '가나다라마바사아자차카타파하가나다라마바사아자차카타파하';

      await user.type(titleInput, longText);

      // maxLength가 21이므로 21자까지만 입력되어야 함
      expect(titleInput).toHaveAttribute('maxLength', '21');
      expect(screen.getByText(/21 \/ 21자/)).toBeInTheDocument();
    });

    test('알림 내용이 최대 길이(100자)를 초과하면 입력이 제한되어야 한다', async () => {
      const user = userEvent.setup();
      render(<PushNotificationPage />);

      const bodyInput = screen.getByLabelText(/알림 내용/);
      const longText = '가'.repeat(101);

      await user.type(bodyInput, longText);

      // maxLength가 100이므로 100자까지만 입력되어야 함
      expect(bodyInput).toHaveAttribute('maxLength', '100');
      expect(screen.getByText(/100 \/ 100자/)).toBeInTheDocument();
    });

    test('특수 문자가 포함된 알림명으로도 알림 전송이 가능해야 한다', async () => {
      const user = userEvent.setup();
      render(<PushNotificationPage />);

      const nameInput = screen.getByLabelText(/알림명/);
      const titleInput = screen.getByLabelText(/알림 제목/);
      const bodyInput = screen.getByLabelText(/알림 내용/);

      await user.type(nameInput, '테스트 알림!@#$%^&*()');
      await user.type(titleInput, '테스트 제목');
      await user.type(bodyInput, '테스트 내용');

      const applyButton = screen.getByRole('button', {
        name: '발송 내용 확인',
      });
      await user.click(applyButton);

      expect(screen.getByTestId('confirm-modal')).toBeInTheDocument();
    });

    test('URL에 특수 문자가 포함되어도 알림 전송이 가능해야 한다', async () => {
      vi.mocked(postPushNotificationAPI).mockResolvedValue(undefined);
      const user = userEvent.setup();
      render(<PushNotificationPage />);

      const nameInput = screen.getByLabelText(/알림명/);
      const titleInput = screen.getByLabelText(/알림 제목/);
      const bodyInput = screen.getByLabelText(/알림 내용/);
      const urlInput = screen.getByLabelText(/알림 클릭 시 연결되는 주소/);

      await user.type(nameInput, '테스트 알림');
      await user.type(titleInput, '테스트 제목');
      await user.type(bodyInput, '테스트 내용');
      await user.clear(urlInput);
      await user.type(urlInput, '/board/notice?page=1&id=123');

      const applyButton = screen.getByRole('button', {
        name: '발송 내용 확인',
      });
      await user.click(applyButton);

      const confirmButton = screen.getByRole('button', { name: '즉시 발송' });
      await user.click(confirmButton);

      await waitFor(() => {
        expect(postPushNotificationAPI).toHaveBeenCalledWith(
          expect.objectContaining({
            url: '/board/notice?page=1&id=123',
            isExternal: false,
          })
        );
      });
    });

    test('알림명에 줄바꿈 문자가 포함되어도 알림 전송이 가능해야 한다', async () => {
      const user = userEvent.setup();
      render(<PushNotificationPage />);

      const nameInput = screen.getByLabelText(/알림명/);
      const titleInput = screen.getByLabelText(/알림 제목/);
      const bodyInput = screen.getByLabelText(/알림 내용/);

      await user.type(nameInput, '테스트\n알림');
      await user.type(titleInput, '테스트 제목');
      await user.type(bodyInput, '테스트 내용');

      const applyButton = screen.getByRole('button', {
        name: '발송 내용 확인',
      });
      await user.click(applyButton);

      expect(screen.getByTestId('confirm-modal')).toBeInTheDocument();
    });

    test('초기화 버튼 클릭 시 라디오 버튼과 URL 타입이 초기값으로 돌아간다', async () => {
      const user = userEvent.setup();
      render(<PushNotificationPage />);

      const marketingFalseRadio = screen.getByLabelText(/정보성/);
      await user.click(marketingFalseRadio);

      const testFalseRadio =
        screen.getByLabelText(/푸시 알림 허용 회원 전체에게 발송/);
      await user.click(testFalseRadio);

      await user.click(screen.getByLabelText(/외부 URL/));

      const resetButton = screen.getByRole('button', { name: '입력 초기화' });
      await user.click(resetButton);

      const marketingTrueRadio =
        screen.getByLabelText(/광고성 \(이벤트 홍보 등\)/);
      const testTrueRadio = screen.getByLabelText(/관리자에게만 테스트 발송/);
      const internalUrlRadio = screen.getByLabelText(/스노로즈 내부 URL/);

      expect(marketingTrueRadio).toBeChecked();
      expect(testTrueRadio).toBeChecked();
      expect(internalUrlRadio).toBeChecked();
    });

    test('API 호출 중에 다시 확인 버튼을 클릭해도 중복 호출되지 않아야 한다', async () => {
      let resolvePromise: (value: void) => void;
      const promise = new Promise<void>((resolve) => {
        resolvePromise = resolve;
      });
      vi.mocked(postPushNotificationAPI).mockReturnValue(promise);

      const user = userEvent.setup();
      render(<PushNotificationPage />);

      const nameInput = screen.getByLabelText(/알림명/);
      const titleInput = screen.getByLabelText(/알림 제목/);
      const bodyInput = screen.getByLabelText(/알림 내용/);

      await user.type(nameInput, '테스트 알림');
      await user.type(titleInput, '테스트 제목');
      await user.type(bodyInput, '테스트 내용');

      const applyButton = screen.getByRole('button', {
        name: '발송 내용 확인',
      });
      await user.click(applyButton);

      const confirmButton = screen.getByRole('button', { name: '즉시 발송' });
      await user.click(confirmButton);

      await waitFor(() => {
        expect(
          screen.getByRole('button', { name: '발송 중...' })
        ).toBeDisabled();
      });

      // API 호출 중에 다시 클릭 시도
      await user.click(confirmButton);

      // API는 한 번만 호출되어야 함 (중복 호출 방지 필요)
      expect(postPushNotificationAPI).toHaveBeenCalledTimes(1);

      // Promise 해결
      await act(async () => {
        resolvePromise!(undefined);
        await promise;
      });
    });

    test('URL 입력 타입 기본값은 스노로즈 내부 URL이다', () => {
      render(<PushNotificationPage />);

      const internalUrlRadio = screen.getByLabelText(/스노로즈 내부 URL/);
      expect(internalUrlRadio).toBeChecked();
    });

    test('URL 타입을 변경해도 입력한 URL은 유지된다', async () => {
      const user = userEvent.setup();
      render(<PushNotificationPage />);

      const urlInput = screen.getByLabelText(/알림 클릭 시 연결되는 주소/);

      await user.clear(urlInput);
      await user.type(urlInput, '/board/notice/post/123');
      await user.click(screen.getByLabelText(/외부 URL/));

      expect(urlInput).toHaveValue('/board/notice/post/123');

      await user.click(screen.getByLabelText(/스노로즈 내부 URL/));

      expect(urlInput).toHaveValue('/board/notice/post/123');
    });

    test.each([
      ['base URL', 'https://www.snorose.com'],
      ['https 전체 URL', 'https://www.snorose.com/board/notice/post/1869958'],
      ['http 전체 URL', 'http://www.snorose.com/board/notice/post/1869958'],
    ])(
      '내부 URL 모드에서 스노로즈 %s를 입력하면 토스트만 뜨고 모달은 열리지 않는다',
      async (_, url) => {
        const user = userEvent.setup();
        render(<PushNotificationPage />);

        const nameInput = screen.getByLabelText(/알림명/);
        const titleInput = screen.getByLabelText(/알림 제목/);
        const bodyInput = screen.getByLabelText(/알림 내용/);
        const urlInput = screen.getByLabelText(/알림 클릭 시 연결되는 주소/);

        await user.type(nameInput, '테스트 알림');
        await user.type(titleInput, '테스트 제목');
        await user.type(bodyInput, '테스트 내용');
        await user.clear(urlInput);
        await user.type(urlInput, url);

        expect(screen.getByLabelText(/스노로즈 내부 URL/)).toBeChecked();

        const applyButton = screen.getByRole('button', {
          name: '발송 내용 확인',
        });
        await user.click(applyButton);

        expect(toast.info).toHaveBeenCalledWith(
          '기본 주소("https://www.snorose.com")를 제외한 경로만 입력해 주세요.'
        );
        expect(screen.queryByTestId('confirm-modal')).not.toBeInTheDocument();
      }
    );

    test('외부 URL 모드에서 스노로즈 전체(https) 주소를 입력하면 모달이 열리고 API 호출 시 그대로 전달된다', async () => {
      vi.mocked(postPushNotificationAPI).mockResolvedValue(undefined);
      const user = userEvent.setup();
      render(<PushNotificationPage />);

      const nameInput = screen.getByLabelText(/알림명/);
      const titleInput = screen.getByLabelText(/알림 제목/);
      const bodyInput = screen.getByLabelText(/알림 내용/);
      const urlInput = screen.getByLabelText(/알림 클릭 시 연결되는 주소/);

      await user.click(screen.getByLabelText(/외부 URL/));

      await user.type(nameInput, '테스트 알림');
      await user.type(titleInput, '테스트 제목');
      await user.type(bodyInput, '테스트 내용');
      await user.clear(urlInput);
      await user.type(
        urlInput,
        'https://www.snorose.com/board/notice/post/1869958'
      );

      const applyButton = screen.getByRole('button', {
        name: '발송 내용 확인',
      });
      await user.click(applyButton);

      expect(screen.getByTestId('confirm-modal')).toBeInTheDocument();
      const modalUrl = screen.getByTestId('modal-url');
      expect(modalUrl).toHaveTextContent(
        'URL: https://www.snorose.com/board/notice/post/1869958'
      );

      const confirmButton = screen.getByRole('button', { name: '즉시 발송' });
      await user.click(confirmButton);

      await waitFor(() => {
        expect(postPushNotificationAPI).toHaveBeenCalledWith(
          expect.objectContaining({
            url: 'https://www.snorose.com/board/notice/post/1869958',
            isExternal: true,
          })
        );
      });
    });

    test('외부 URL 모드에서 스노로즈 전체(http) 주소를 입력하면 https로 변환되어 전달된다', async () => {
      vi.mocked(postPushNotificationAPI).mockResolvedValue(undefined);
      const user = userEvent.setup();
      render(<PushNotificationPage />);

      const nameInput = screen.getByLabelText(/알림명/);
      const titleInput = screen.getByLabelText(/알림 제목/);
      const bodyInput = screen.getByLabelText(/알림 내용/);
      const urlInput = screen.getByLabelText(/알림 클릭 시 연결되는 주소/);

      await user.click(screen.getByLabelText(/외부 URL/));

      await user.type(nameInput, '테스트 알림');
      await user.type(titleInput, '테스트 제목');
      await user.type(bodyInput, '테스트 내용');
      await user.clear(urlInput);
      await user.type(
        urlInput,
        'http://www.snorose.com/board/notice/post/1869958'
      );

      const applyButton = screen.getByRole('button', {
        name: '발송 내용 확인',
      });
      await user.click(applyButton);

      expect(screen.getByTestId('confirm-modal')).toBeInTheDocument();
      const modalUrl = screen.getByTestId('modal-url');
      expect(modalUrl).toHaveTextContent(
        'URL: https://www.snorose.com/board/notice/post/1869958'
      );

      const confirmButton = screen.getByRole('button', { name: '즉시 발송' });
      await user.click(confirmButton);

      await waitFor(() => {
        expect(postPushNotificationAPI).toHaveBeenCalledWith(
          expect.objectContaining({
            url: 'https://www.snorose.com/board/notice/post/1869958',
            isExternal: true,
          })
        );
      });
    });

    test('외부 URL 모드에서 내부 경로를 입력하면 토스트만 뜨고 모달은 열리지 않는다', async () => {
      const user = userEvent.setup();
      render(<PushNotificationPage />);

      const nameInput = screen.getByLabelText(/알림명/);
      const titleInput = screen.getByLabelText(/알림 제목/);
      const bodyInput = screen.getByLabelText(/알림 내용/);
      const urlInput = screen.getByLabelText(/알림 클릭 시 연결되는 주소/);

      await user.type(nameInput, '테스트 알림');
      await user.type(titleInput, '테스트 제목');
      await user.type(bodyInput, '테스트 내용');
      await user.clear(urlInput);
      await user.type(urlInput, '/board/notice/post/123');
      await user.click(screen.getByLabelText(/외부 URL/));

      const applyButton = screen.getByRole('button', {
        name: '발송 내용 확인',
      });
      await user.click(applyButton);

      expect(toast.info).toHaveBeenCalledWith(
        '외부 URL은 도메인을 포함한 주소를 입력해 주세요. (예: https://example.com)'
      );
      expect(urlInput).toHaveValue('/board/notice/post/123');
      expect(screen.queryByTestId('confirm-modal')).not.toBeInTheDocument();
    });

    test('외부 URL 모드에서 프로토콜 없이 입력하면 https를 붙여 전달된다', async () => {
      vi.mocked(postPushNotificationAPI).mockResolvedValue(undefined);
      const user = userEvent.setup();
      render(<PushNotificationPage />);

      const nameInput = screen.getByLabelText(/알림명/);
      const titleInput = screen.getByLabelText(/알림 제목/);
      const bodyInput = screen.getByLabelText(/알림 내용/);
      const urlInput = screen.getByLabelText(/알림 클릭 시 연결되는 주소/);

      await user.click(screen.getByLabelText(/외부 URL/));

      await user.type(nameInput, '테스트 알림');
      await user.type(titleInput, '테스트 제목');
      await user.type(bodyInput, '테스트 내용');
      await user.clear(urlInput);
      await user.type(urlInput, 'example.com/some/path');

      const applyButton = screen.getByRole('button', {
        name: '발송 내용 확인',
      });
      await user.click(applyButton);

      expect(screen.getByTestId('confirm-modal')).toBeInTheDocument();
      const modalUrl = screen.getByTestId('modal-url');
      expect(modalUrl).toHaveTextContent('URL: https://example.com/some/path');

      const confirmButton = screen.getByRole('button', { name: '즉시 발송' });
      await user.click(confirmButton);

      await waitFor(() => {
        expect(postPushNotificationAPI).toHaveBeenCalledWith(
          expect.objectContaining({
            url: 'https://example.com/some/path',
            isExternal: true,
          })
        );
      });
    });

    test('내부 URL 모드에서 다른 도메인의 전체 URL을 입력하면 토스트만 뜨고 모달은 열리지 않는다', async () => {
      const user = userEvent.setup();
      render(<PushNotificationPage />);

      const nameInput = screen.getByLabelText(/알림명/);
      const titleInput = screen.getByLabelText(/알림 제목/);
      const bodyInput = screen.getByLabelText(/알림 내용/);
      const urlInput = screen.getByLabelText(/알림 클릭 시 연결되는 주소/);

      await user.type(nameInput, '테스트 알림');
      await user.type(titleInput, '테스트 제목');
      await user.type(bodyInput, '테스트 내용');
      await user.clear(urlInput);
      await user.type(urlInput, 'https://example.com/some/path');

      expect(screen.getByLabelText(/스노로즈 내부 URL/)).toBeChecked();

      const applyButton = screen.getByRole('button', {
        name: '발송 내용 확인',
      });
      await user.click(applyButton);

      expect(toast.info).toHaveBeenCalledWith(
        '내부 URL 모드에서는 경로만 입력할 수 있습니다. (예: /board/notice)'
      );
      expect(screen.queryByTestId('confirm-modal')).not.toBeInTheDocument();
    });

    test('URL을 수정하지 않고 기본값(/)을 사용할 때 모달에는 절대 경로가 표시되어야 한다', async () => {
      const user = userEvent.setup();
      render(<PushNotificationPage />);

      const nameInput = screen.getByLabelText(/알림명/);
      const titleInput = screen.getByLabelText(/알림 제목/);
      const bodyInput = screen.getByLabelText(/알림 내용/);

      await user.type(nameInput, '테스트 알림');
      await user.type(titleInput, '테스트 제목');
      await user.type(bodyInput, '테스트 내용');

      // URL 입력란은 비운 채(내부 기본 = 플레이스홀더만 보임) 전송

      const applyButton = screen.getByRole('button', {
        name: '발송 내용 확인',
      });
      await user.click(applyButton);

      // 모달이 열렸는지 확인
      expect(screen.getByTestId('confirm-modal')).toBeInTheDocument();

      // 모달에는 저장될 절대 경로가 표시되어야 함
      const modalUrl = screen.getByTestId('modal-url');
      expect(modalUrl).toHaveTextContent('URL: /');
    });

    test('URL이 빈 문자열일 때 모달에는 절대 경로 기본값이 표시된다', async () => {
      const user = userEvent.setup();
      render(<PushNotificationPage />);

      const nameInput = screen.getByLabelText(/알림명/);
      const titleInput = screen.getByLabelText(/알림 제목/);
      const bodyInput = screen.getByLabelText(/알림 내용/);
      const urlInput = screen.getByLabelText(/알림 클릭 시 연결되는 주소/);

      await user.type(nameInput, '테스트 알림');
      await user.type(titleInput, '테스트 제목');
      await user.type(bodyInput, '테스트 내용');
      await user.clear(urlInput);

      const applyButton = screen.getByRole('button', {
        name: '발송 내용 확인',
      });
      await user.click(applyButton);

      // 모달이 열렸는지 확인
      expect(screen.getByTestId('confirm-modal')).toBeInTheDocument();

      // 모달에는 저장될 절대 경로가 표시되어야 함
      const modalUrl = screen.getByTestId('modal-url');
      expect(modalUrl).toHaveTextContent('URL: /');
    });

    test('URL이 빈 문자열일 때 API 호출 시 절대 경로로 전달된다', async () => {
      vi.mocked(postPushNotificationAPI).mockResolvedValue(undefined);
      const user = userEvent.setup();
      render(<PushNotificationPage />);

      const nameInput = screen.getByLabelText(/알림명/);
      const titleInput = screen.getByLabelText(/알림 제목/);
      const bodyInput = screen.getByLabelText(/알림 내용/);
      const urlInput = screen.getByLabelText(/알림 클릭 시 연결되는 주소/);

      await user.type(nameInput, '테스트 알림');
      await user.type(titleInput, '테스트 제목');
      await user.type(bodyInput, '테스트 내용');
      await user.clear(urlInput);

      const applyButton = screen.getByRole('button', {
        name: '발송 내용 확인',
      });
      await user.click(applyButton);

      const confirmButton = screen.getByRole('button', { name: '즉시 발송' });
      await user.click(confirmButton);

      // API 호출 시 URL이 절대 경로로 전달되어야 함
      await waitFor(() => {
        expect(postPushNotificationAPI).toHaveBeenCalledWith({
          name: '테스트 알림',
          title: '테스트 제목',
          body: '테스트 내용',
          url: '/',
          isMarketing: true,
          targetType: 'TEST',
          isExternal: false,
        });
      });
    });
  });
});
