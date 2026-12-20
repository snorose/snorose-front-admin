import { useQuery } from '@tanstack/react-query';

const TAGS_URL =
  'https://api.github.com/repos/snorose/snorose-front-admin/tags';
const RELEASE_TAG = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const PAGE_SIZE = 100;

type RepositoryTag = { name: string; commit: { sha: string } };

async function fetchReleaseVersion(sha: string | null, signal: AbortSignal) {
  const matchingTags: string[] = [];

  for (let page = 1; ; page += 1) {
    const response = await fetch(
      `${TAGS_URL}?per_page=${PAGE_SIZE}&page=${page}`,
      { cache: 'no-cache', signal }
    );
    if (!response.ok) {
      throw new Error(`GitHub 태그 조회 실패 (${response.status})`);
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
    staleTime: (query) => (query.state.data ? Infinity : 120_000),
    retry: false,
    // 배포 검사와 릴리스 발행 사이에 페이지를 열었을 수 있다.
    refetchInterval: (query) =>
      query.state.status === 'success' &&
      query.state.data === null &&
      query.state.dataUpdateCount < 20
        ? 120_000
        : false,
  });

  return data;
}
