import { type PropsWithChildren } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useReleaseVersion } from './useReleaseVersion';

const sha = 'a'.repeat(40);
const previousSha = 'b'.repeat(40);
const tag = (name: string, commitSha = sha) => ({
  name,
  commit: { sha: commitSha },
});

function renderVersion(commit: string | null = sha) {
  const client = new QueryClient();
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );

  return {
    client,
    ...renderHook(() => useReleaseVersion(commit), { wrapper }),
  };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('useReleaseVersion', () => {
  it('다른 SHA의 최신 태그나 사전 릴리스보다 현재 배포의 정식 태그를 표시한다', async () => {
    const firstPage = Array.from({ length: 100 }, (_, i) =>
      tag(`v2.${i}.0`, previousSha)
    );
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(Response.json(firstPage))
      .mockResolvedValueOnce(
        Response.json([tag('v1.12.0-rc.1'), tag('v1.11.0'), tag('v1.9.0')])
      );
    vi.stubGlobal('fetch', fetch);

    const { result } = renderVersion();

    await waitFor(() => expect(result.current).toBe('1.11.0'));
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it.each([
    { previousTags: [tag('v1.11.0', previousSha)], version: '1.12.0' },
    { previousTags: [], version: '0.1.0' },
  ])(
    '현재 배포의 태그가 발행된 뒤 $version 버전을 표시한다',
    async ({ previousTags, version }) => {
      vi.useFakeTimers();
      const fetch = vi
        .fn()
        .mockResolvedValueOnce(Response.json(previousTags))
        .mockResolvedValueOnce(
          Response.json([tag(`v${version}`), ...previousTags])
        );
      vi.stubGlobal('fetch', fetch);

      const { result } = renderVersion();

      await act(() => vi.advanceTimersByTimeAsync(119_999));
      expect(result.current).toBeNull();
      expect(fetch).toHaveBeenCalledTimes(1);

      await act(() => vi.advanceTimersByTimeAsync(2));
      expect(result.current).toBe(version);
      expect(fetch).toHaveBeenCalledTimes(2);
    }
  );

  it('일시적인 503 응답을 받으면 한 번 더 조회해 배지를 복구한다', async () => {
    vi.useFakeTimers();
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(Response.json([tag('v1.12.0')]));
    vi.stubGlobal('fetch', fetch);
    const { result } = renderVersion();

    await act(() => vi.advanceTimersByTimeAsync(119_999));
    expect(result.current).toBeUndefined();
    expect(fetch).toHaveBeenCalledTimes(1);

    await act(() => vi.advanceTimersByTimeAsync(2));
    expect(result.current).toBe('1.12.0');

    await act(() => vi.advanceTimersByTimeAsync(360_000));
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('추가 조회에서도 태그가 없으면 자동 조회를 중단한다', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn().mockImplementation(() => Response.json([]));
    vi.stubGlobal('fetch', fetch);
    const { result } = renderVersion();

    await act(() => vi.advanceTimersByTimeAsync(360_000));

    expect(result.current).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('요청 제한 응답을 받으면 추가 조회를 하지 않는다', async () => {
    vi.useFakeTimers();
    const fetch = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 403 }));
    vi.stubGlobal('fetch', fetch);

    renderVersion();
    await act(() => vi.advanceTimersByTimeAsync(360_000));

    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('운영 배포 SHA가 없으면 태그를 조회하지 않는다', () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);

    const { result } = renderVersion(null);

    expect(result.current).toBeUndefined();
    expect(fetch).not.toHaveBeenCalled();
  });
});
