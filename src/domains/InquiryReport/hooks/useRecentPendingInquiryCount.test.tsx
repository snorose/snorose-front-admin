import type { PropsWithChildren } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import {
  getAdminInquiryNewStatusAPI,
  updateAdminInquiryStatusAPI,
} from '@/apis/inquiries';

import { useRecentPendingInquiryCount } from './useRecentPendingInquiryCount';
import { useUpdateInquiryStatus } from './useUpdateInquiryStatus';

vi.mock('@/apis/inquiries', () => ({
  getAdminInquiryNewStatusAPI: vi.fn(),
  updateAdminInquiryStatusAPI: vi.fn(),
}));
vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return function Wrapper({ children }: PropsWithChildren) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  };
}

beforeEach(() => vi.resetAllMocks());
afterEach(() => vi.useRealTimers());

test('전용 API가 반환한 개수를 사용하고 목록 API는 조회하지 않는다', async () => {
  vi.mocked(getAdminInquiryNewStatusAPI).mockResolvedValue({ newCount: 5 });
  const { result } = renderHook(() => useRecentPendingInquiryCount(), {
    wrapper: createWrapper(),
  });
  await waitFor(() => expect(result.current.data).toBe(5));
  expect(getAdminInquiryNewStatusAPI).toHaveBeenCalledExactlyOnceWith(
    expect.any(AbortSignal)
  );
});

test('조회 실패를 0건으로 처리하지 않는다', async () => {
  vi.mocked(getAdminInquiryNewStatusAPI).mockRejectedValue(
    new Error('조회 실패')
  );
  const { result } = renderHook(() => useRecentPendingInquiryCount(), {
    wrapper: createWrapper(),
  });
  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(result.current.data).toBeUndefined();
});

test('상태를 답변 완료로 변경하면 배지 건수도 바로 다시 조회한다', async () => {
  vi.mocked(getAdminInquiryNewStatusAPI).mockResolvedValue({ newCount: 1 });
  vi.mocked(updateAdminInquiryStatusAPI).mockResolvedValue({ inquiryId: 1 });
  const { result } = renderHook(
    () => ({
      count: useRecentPendingInquiryCount(),
      updateStatus: useUpdateInquiryStatus(),
    }),
    { wrapper: createWrapper() }
  );
  await waitFor(() => expect(result.current.count.data).toBe(1));
  vi.mocked(getAdminInquiryNewStatusAPI).mockResolvedValue({ newCount: 0 });
  await act(async () => {
    await result.current.updateStatus.mutateAsync({
      inquiryId: 1,
      status: 'COMPLETED',
    });
  });
  await waitFor(() => expect(result.current.count.data).toBe(0));
});

test('1분마다 한 번씩 재조회하여 서버가 집계한 최신 개수를 반영한다', async () => {
  vi.useFakeTimers();
  vi.mocked(getAdminInquiryNewStatusAPI).mockResolvedValue({ newCount: 5 });
  const { result } = renderHook(() => useRecentPendingInquiryCount(), {
    wrapper: createWrapper(),
  });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1);
  });
  expect(result.current.data).toBe(5);
  expect(getAdminInquiryNewStatusAPI).toHaveBeenCalledTimes(1);

  vi.mocked(getAdminInquiryNewStatusAPI).mockResolvedValue({ newCount: 0 });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(59_998);
  });
  expect(getAdminInquiryNewStatusAPI).toHaveBeenCalledTimes(1);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(2);
  });
  expect(result.current.data).toBe(0);
  expect(getAdminInquiryNewStatusAPI).toHaveBeenCalledTimes(2);

  vi.mocked(getAdminInquiryNewStatusAPI).mockResolvedValue({ newCount: 2 });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(60_000);
  });
  expect(result.current.data).toBe(2);
  expect(getAdminInquiryNewStatusAPI).toHaveBeenCalledTimes(3);
});

test('사이드바가 해제되면 진행 중인 조회를 취소한다', async () => {
  let requestSignal: AbortSignal | undefined;
  vi.mocked(getAdminInquiryNewStatusAPI).mockImplementation((signal) => {
    requestSignal = signal;
    return new Promise((_, reject) => {
      signal?.addEventListener('abort', () =>
        reject(new DOMException('Aborted', 'AbortError'))
      );
    });
  });
  const { unmount } = renderHook(() => useRecentPendingInquiryCount(), {
    wrapper: createWrapper(),
  });
  await waitFor(() => expect(requestSignal).toBeDefined());
  unmount();
  expect(requestSignal?.aborted).toBe(true);
});
