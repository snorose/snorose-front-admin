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

afterEach(() => vi.unstubAllGlobals());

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
      const fetch = vi
        .fn()
        .mockResolvedValueOnce(Response.json(previousTags))
        .mockResolvedValueOnce(
          Response.json([tag(`v${version}`), ...previousTags])
        );
      vi.stubGlobal('fetch', fetch);

      const { client, result } = renderVersion();

      await waitFor(() => expect(result.current).toBeNull());
      await act(async () => {
        await client.refetchQueries({
          queryKey: ['production-release-version', sha],
        });
      });
      await waitFor(() => expect(result.current).toBe(version));
    }
  );

  it('운영 배포 SHA가 없으면 태그를 조회하지 않는다', () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);

    const { result } = renderVersion(null);

    expect(result.current).toBeUndefined();
    expect(fetch).not.toHaveBeenCalled();
  });
});
