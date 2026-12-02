import type { PropsWithChildren } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';

import type { AdminInquiryListResult, InquiryListItem } from '@/shared/types';

import { getAdminInquiriesAPI } from '@/apis/inquiries';

import { useInquiryList } from './useInquiryList';

vi.mock('@/apis/inquiries', () => ({ getAdminInquiriesAPI: vi.fn() }));

const item: InquiryListItem = {
  postId: 1,
  title: '문의',
  encryptedUserId: 'author',
  userLoginId: 'snow',
  createdAt: '2026-11-30T12:00:00',
  updatedAt: null,
  isEdited: false,
  status: 'PENDING',
  group: 'REPORT',
  subGroup: 'USER_REPORT',
};
const page: AdminInquiryListResult = {
  hasNext: true,
  totalPage: 12,
  totalCount: 117,
  currentCount: 1,
  data: [item],
};

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return function Wrapper({ children }: PropsWithChildren) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  };
}

beforeEach(() => vi.resetAllMocks());

test('서버 페이지 수와 현재 페이지를 사용하고 다음 페이지를 미리 수집하지 않는다', async () => {
  vi.mocked(getAdminInquiriesAPI).mockResolvedValue(page);
  const filters = {
    page: 2,
    searchKey: '20260000',
    group: 'REPORT',
    subGroup: 'USER_REPORT',
    status: 'PENDING',
  } as const;
  const { result } = renderHook(() => useInquiryList(filters), {
    wrapper: createWrapper(),
  });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(result.current.data).toEqual(page);
  expect(getAdminInquiriesAPI).toHaveBeenCalledExactlyOnceWith(
    filters,
    expect.anything()
  );
});

test('페이지를 바꾸면 해당 페이지만 요청하고 서버가 보낸 전체 페이지 수를 유지한다', async () => {
  vi.mocked(getAdminInquiriesAPI).mockImplementation(async (params) => ({
    ...page,
    data: [{ ...item, postId: (params?.page ?? 0) + 1 }],
  }));
  const { result, rerender } = renderHook(
    ({ page }) => useInquiryList({ page }),
    { wrapper: createWrapper(), initialProps: { page: 0 } }
  );
  await waitFor(() => expect(result.current.data?.data[0].postId).toBe(1));
  rerender({ page: 1 });
  await waitFor(() => expect(result.current.data?.data[0].postId).toBe(2));
  expect(result.current.data?.totalPage).toBe(12);
  expect(getAdminInquiriesAPI).toHaveBeenCalledTimes(2);
});

test('검색 조건 변경 시 이전 요청을 취소하고 새 검색 결과만 표시한다', async () => {
  let previousSignal: AbortSignal | undefined;
  vi.mocked(getAdminInquiriesAPI).mockImplementation((params, signal) => {
    if (params?.searchKey === '이전') {
      previousSignal = signal;
      return new Promise((_, reject) =>
        signal?.addEventListener('abort', () =>
          reject(new DOMException('Aborted', 'AbortError'))
        )
      );
    }
    return Promise.resolve(page);
  });
  const { result, rerender } = renderHook(
    ({ searchKey }) => useInquiryList({ searchKey }),
    { wrapper: createWrapper(), initialProps: { searchKey: '이전' } }
  );
  await waitFor(() => expect(previousSignal).toBeDefined());
  rerender({ searchKey: '새 검색' });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(previousSignal?.aborted).toBe(true);
  expect(result.current.data).toEqual(page);
});
