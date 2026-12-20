import { useQuery } from '@tanstack/react-query';

const TAGS_URL =
  'https://api.github.com/repos/snorose/snorose-front-admin/tags';
const RELEASE_TAG = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const PAGE_SIZE = 100;
const FOLLOW_UP_DELAY = 120_000;

type RepositoryTag = { name: string; commit: { sha: string } };

class ReleaseVersionHttpError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`GitHub 태그 조회 실패 (${status})`);
    this.status = status;
  }
}

async function fetchReleaseVersion(sha: string | null, signal: AbortSignal) {
  const matchingTags: string[] = [];

  for (let page = 1; ; page += 1) {
    const response = await fetch(
      `${TAGS_URL}?per_page=${PAGE_SIZE}&page=${page}`,
      { cache: 'no-cache', signal }
    );
    if (!response.ok) {
      throw new ReleaseVersionHttpError(response.status);
    }

    const tags = (await response.json()) as RepositoryTag[];
    for (const tag of tags) {
      if (tag.commit.sha === sha && RELEASE_TAG.test(tag.name)) {
        matchingTags.push(tag.name);
      }
    }

    if (tags.length < PAGE_SIZE) break;
  }

  matchingTags.sort((left, right) =>
    right.localeCompare(left, 'en', { numeric: true })
  );
  return matchingTags[0]?.slice(1) ?? null;
}

export function useReleaseVersion(sha: string | null) {
  const { data } = useQuery({
    queryKey: ['production-release-version', sha],
    queryFn: ({ signal }) => fetchReleaseVersion(sha, signal),
    enabled: Boolean(sha),
    staleTime: Infinity,
    retry: false,
    retryOnMount: false,
    refetchOnMount: false,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    refetchInterval: ({ state }) => {
      // 릴리스 발행 지연이나 일시 오류가 발생했을 때 한 번만 더 확인한다.
      if (state.data || state.dataUpdateCount + state.errorUpdateCount !== 1)
        return false;

      const { error } = state;
      const isTransientError =
        error instanceof TypeError ||
        (error instanceof ReleaseVersionHttpError && error.status >= 500);

      return state.data === null || isTransientError ? FOLLOW_UP_DELAY : false;
    },
  });

  return data;
}
