import { beforeEach, describe, expect, test, vi } from 'vitest';

import { axiosInstance } from '@/shared/axios/instance';

import { bulkDeletePosts } from './posts';

vi.mock('@/shared/axios/instance', () => ({
  axiosInstance: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

const success = <T>(result: T) => ({
  data: {
    isSuccess: true,
    code: 1000,
    message: '요청에 성공했습니다.',
    result,
  },
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe('bulkDeletePosts', () => {
  test('DELETE /v2/admin/posts로 postIds와 memo를 전달하고 V2 결과를 반환한다', async () => {
    const result = {
      requestedCount: 3,
      succeededCount: 2,
      succeededPostIds: [1, 2],
      failedPosts: [{ postId: 3, reason: 'NOT_FOUND_POST' }],
    };
    vi.mocked(axiosInstance.delete).mockResolvedValue(success(result));

    expect(await bulkDeletePosts([1, 2, 3], '운영 정책 위반으로 삭제')).toEqual(
      result
    );
    expect(axiosInstance.delete).toHaveBeenCalledExactlyOnceWith(
      '/v2/admin/posts',
      {
        data: { postIds: [1, 2, 3], memo: '운영 정책 위반으로 삭제' },
      }
    );
  });
});
