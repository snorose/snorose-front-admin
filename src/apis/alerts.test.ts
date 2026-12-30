import { beforeEach, expect, test, vi } from 'vitest';

import { axiosInstance } from '@/shared/axios/instance';
import type { PushNotification } from '@/shared/types';

import {
  getPushNotificationHistoryAPI,
  postPushNotificationAPI,
} from './alerts';

vi.mock('@/shared/axios/instance', () => ({
  axiosInstance: { get: vi.fn(), post: vi.fn() },
}));

const request: PushNotification = {
  name: '예약 안내',
  title: '공지',
  body: '안내 내용',
  url: '/',
  isExternal: false,
  isMarketing: false,
  targetType: 'FILTERED',
  major: '수학',
  adId: 'ad_202606_wellage',
  scheduledAt: '2099-01-01T09:30',
};

beforeEach(() => vi.clearAllMocks());

test('발송 API에 대상 조건과 예약 일시를 전달한다', async () => {
  vi.mocked(axiosInstance.post).mockResolvedValue({
    data: {
      isSuccess: true,
      code: 1000,
      message: '요청에 성공하였습니다.',
      result: '알림 예약 완료',
    },
  });
  await postPushNotificationAPI(request);
  expect(axiosInstance.post).toHaveBeenCalledExactlyOnceWith(
    '/v1/admin/alerts',
    request
  );
});

test('HTTP 성공 응답이어도 발송 실패 결과는 오류로 처리한다', async () => {
  vi.mocked(axiosInstance.post).mockResolvedValue({
    data: {
      isSuccess: false,
      code: '2802',
      message: '발송 대상자가 존재하지 않습니다.',
    },
  });
  await expect(postPushNotificationAPI(request)).rejects.toThrow(
    '발송 대상자가 존재하지 않습니다.'
  );
});

test('HTTP 오류는 서버 메시지와 함께 호출자에게 전달한다', async () => {
  const error = {
    isAxiosError: true,
    response: {
      status: 400,
      data: {
        code: '2803',
        message: '예약 일시는 현재 일시 이후만 가능합니다.',
      },
    },
  };
  vi.mocked(axiosInstance.post).mockRejectedValue(error);
  await expect(postPushNotificationAPI(request)).rejects.toBe(error);
});

test('발송 이력 요청에서 화면 페이지 번호를 서버의 0 기반 번호로 변환한다', async () => {
  const result = {
    hasNext: false,
    totalPage: 2,
    totalCount: 11,
    currentCount: 1,
    data: [],
  };
  vi.mocked(axiosInstance.get).mockResolvedValue({
    data: { isSuccess: true, result },
  });
  const { signal } = new AbortController();

  await expect(getPushNotificationHistoryAPI(2, signal)).resolves.toEqual(
    result
  );
  expect(axiosInstance.get).toHaveBeenCalledExactlyOnceWith(
    '/v1/admin/alerts',
    {
      params: { page: 1 },
      signal,
    }
  );
});
