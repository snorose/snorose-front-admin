import { beforeEach, expect, test, vi } from 'vitest';

import { axiosInstance } from '@/shared/axios/instance';

import {
  createAdminFaq,
  deleteAdminFaq,
  getAdminFaqs,
  updateAdminFaq,
} from './faqs';

vi.mock('@/shared/axios/instance', () => ({
  axiosInstance: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

const success = <T>(result: T) => ({
  data: { isSuccess: true, code: 1000, message: '성공', result },
});
beforeEach(() => vi.clearAllMocks());

test('요청한 페이지와 카테고리·취소 signal을 전달하고 서버 페이지 정보를 그대로 반환한다', async () => {
  const result = {
    hasNext: true,
    totalPage: 12,
    totalCount: 117,
    currentCount: 1,
    data: [{ faqId: 1 }],
  };
  vi.mocked(axiosInstance.get).mockResolvedValue(success(result));
  const { signal } = new AbortController();
  expect(await getAdminFaqs({ page: 2, category: '시험후기' }, signal)).toEqual(
    result
  );
  expect(axiosInstance.get).toHaveBeenCalledExactlyOnceWith(
    '/v1/admin/support/faq',
    { params: { page: 2, category: '시험후기' }, signal }
  );
});

test('카테고리를 선택하지 않으면 전체 목록의 첫 페이지만 요청한다', async () => {
  vi.mocked(axiosInstance.get).mockResolvedValue(
    success({
      hasNext: false,
      totalPage: 0,
      totalCount: 0,
      currentCount: 0,
      data: [],
    })
  );
  await getAdminFaqs();
  expect(axiosInstance.get).toHaveBeenCalledExactlyOnceWith(
    '/v1/admin/support/faq',
    { params: { page: 0 } }
  );
});

test('목록 조회 실패를 빈 목록으로 처리하지 않는다', async () => {
  vi.mocked(axiosInstance.get).mockRejectedValue(new Error('목록 조회 실패'));
  await expect(getAdminFaqs()).rejects.toThrow('목록 조회 실패');
});

test('작성·수정은 category를 보내고 경로에는 faqId를 사용한다', async () => {
  const input = {
    category: '계정',
    question: '질문',
    answer: '첫 줄\n\nhttps://example.com',
  };
  vi.mocked(axiosInstance.post).mockResolvedValue(success({ faqId: 23 }));
  vi.mocked(axiosInstance.patch).mockResolvedValue(success({ faqId: 23 }));
  expect(await createAdminFaq(input)).toEqual({ faqId: 23 });
  expect(axiosInstance.post).toHaveBeenCalledWith(
    '/v1/admin/support/faq',
    input
  );
  expect(await updateAdminFaq(23, input)).toEqual({ faqId: 23 });
  expect(axiosInstance.patch).toHaveBeenCalledWith(
    '/v1/admin/support/faq/23',
    input
  );
});

test('삭제는 faqId 경로를 사용한다', async () => {
  vi.mocked(axiosInstance.delete).mockResolvedValue(success({ faqId: 3 }));
  expect(await deleteAdminFaq(3)).toEqual({ faqId: 3 });
  expect(axiosInstance.delete).toHaveBeenCalledWith('/v1/admin/support/faq/3');
});

test('HTTP 성공이어도 isSuccess가 false이면 실패로 처리한다', async () => {
  vi.mocked(axiosInstance.post).mockResolvedValue({
    data: { isSuccess: false, code: 6101, message: '저장할 수 없습니다.' },
  });
  await expect(
    createAdminFaq({ category: '계정', question: '질문', answer: '답변' })
  ).rejects.toThrow('저장할 수 없습니다.');
});
