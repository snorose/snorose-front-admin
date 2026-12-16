import { expect, test, vi } from 'vitest';

import { axiosInstance } from '@/shared/axios/instance';

import {
  getAdminInquiriesAPI,
  getAdminInquiryNewStatusAPI,
  updateAdminInquiryStatusAPI,
} from './inquiries';

vi.mock('@/shared/axios/instance', () => ({
  axiosInstance: { get: vi.fn(), patch: vi.fn() },
}));

test.each([0, 5])(
  '신규 미답변 개수 %i건을 전용 API에서 조회한다',
  async (newCount) => {
    vi.mocked(axiosInstance.get).mockResolvedValue({
      data: {
        isSuccess: true,
        code: 1000,
        message: '요청에 성공하였습니다.',
        result: { newCount },
      },
    });
    const { signal } = new AbortController();
    expect(await getAdminInquiryNewStatusAPI(signal)).toEqual({ newCount });
    expect(axiosInstance.get).toHaveBeenLastCalledWith(
      '/v1/admin/inquiries/new-status',
      { signal }
    );
  }
);

test('보류로 변경할 때 상태 API에 HOLD를 전달한다', async () => {
  vi.mocked(axiosInstance.patch).mockResolvedValue({
    data: { result: { inquiryId: 1 } },
  });
  expect(await updateAdminInquiryStatusAPI(1, { status: 'HOLD' })).toEqual({
    inquiryId: 1,
  });
  expect(axiosInstance.patch).toHaveBeenCalledExactlyOnceWith(
    '/v1/admin/inquiries/1/status',
    { status: 'HOLD' }
  );
});

test('문의·신고 검색 조건과 취소 signal을 전달하고 응답의 그룹·담당자 정보를 보존한다', async () => {
  const row = {
    postId: 1,
    group: 'Report',
    manager: '관리송이',
    encryptedUserId: 'writer-id',
    encryptedAdminId: 'admin-id',
  };
  vi.mocked(axiosInstance.get).mockResolvedValue({
    data: {
      result: {
        hasNext: true,
        totalPage: 12,
        totalCount: 117,
        currentCount: 1,
        data: [row],
      },
    },
  });
  const params = {
    page: 2,
    searchKey: '20260000',
    group: 'REPORT',
    subGroup: 'USER_REPORT',
    status: 'PENDING',
  } as const;
  const { signal } = new AbortController();
  const result = await getAdminInquiriesAPI(params, signal);
  expect(axiosInstance.get).toHaveBeenCalledWith('/v1/admin/inquiries', {
    params,
    signal,
  });
  expect(result).toEqual({
    hasNext: true,
    totalPage: 12,
    totalCount: 117,
    currentCount: 1,
    data: [{ ...row, group: 'REPORT' }],
  });
});
