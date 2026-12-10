import type { PropsWithChildren } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import type {
  InquiryComment,
  InquiryDetail,
  InquiryStatus,
} from '@/shared/types';

import {
  createInquiryCommentAPI,
  deleteInquiryCommentAPI,
  getAdminInquiryCommentsAPI,
  getAdminInquiryDetailAPI,
  updateAdminInquiryStatusAPI,
  updateInquiryCommentAPI,
} from '@/apis/inquiries';

import { useCreateInquiryComment } from './useCreateInquiryComment';
import { useDeleteInquiryComment } from './useDeleteInquiryComment';
import { useUpdateInquiryComment } from './useUpdateInquiryComment';

vi.mock('@/apis/inquiries', () => ({
  createInquiryCommentAPI: vi.fn(),
  deleteInquiryCommentAPI: vi.fn(),
  getAdminInquiryCommentsAPI: vi.fn(),
  getAdminInquiryDetailAPI: vi.fn(),
  updateAdminInquiryStatusAPI: vi.fn(),
  updateInquiryCommentAPI: vi.fn(),
}));
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));

const reply: InquiryComment = {
  id: 1,
  postId: 10,
  userRoleId: 4,
  userDisplay: '관리자',
  isWriter: true,
  isWriterWithdrawn: false,
  content: '안내 답변',
  createdAt: '2026-11-30T12:00:00',
  updatedAt: null,
  isVisible: true,
  isUpdated: false,
  isDeleted: false,
  children: [],
};

function renderMutations() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  client.setQueryData(['inquiries', { page: 0 }], { data: [] });
  function Wrapper({ children }: PropsWithChildren) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  }
  return {
    ...renderHook(
      () => ({
        create: useCreateInquiryComment(10),
        delete: useDeleteInquiryComment(10),
        update: useUpdateInquiryComment(10),
      }),
      { wrapper: Wrapper }
    ),
    client,
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(createInquiryCommentAPI).mockResolvedValue({
    ...reply,
    parentId: null,
  });
  vi.mocked(deleteInquiryCommentAPI).mockResolvedValue({
    ...reply,
    isDeleted: true,
    parentId: null,
  });
  vi.mocked(getAdminInquiryCommentsAPI).mockResolvedValue({
    hasNext: false,
    data: [],
  });
  vi.mocked(getAdminInquiryDetailAPI).mockResolvedValue({
    status: 'PENDING',
  } as InquiryDetail);
  vi.mocked(updateAdminInquiryStatusAPI).mockResolvedValue({ inquiryId: 10 });
  vi.mocked(updateInquiryCommentAPI).mockResolvedValue({
    ...reply,
    parentId: null,
  });
});

describe.each(['등록', '수정'] as const)('댓글 %s 길이 검증', (action) => {
  test.each(['', '   ', '\n\t'])(
    '빈 값이나 공백만 있으면 요청하지 않는다 (%j)',
    async (content) => {
      const { result } = renderMutations();
      await act(async () => {
        const mutation =
          action === '등록'
            ? result.current.create.mutateAsync({ parentId: null, content })
            : result.current.update.mutateAsync({ commentId: 1, content });
        await expect(mutation).rejects.toThrow('내용을 입력하세요.');
      });
      expect(createInquiryCommentAPI).not.toHaveBeenCalled();
      expect(updateInquiryCommentAPI).not.toHaveBeenCalled();
      expect(updateAdminInquiryStatusAPI).not.toHaveBeenCalled();
    }
  );

  test.each([1, 4, 256, 1000])(
    '%i자는 글자 수 제한 없이 앞뒤 공백만 정리해 요청한다',
    async (length) => {
      const { result } = renderMutations();
      const content = '가'.repeat(length);
      await act(async () => {
        if (action === '등록') {
          await result.current.create.mutateAsync({
            parentId: null,
            content: ` ${content} `,
          });
        } else {
          await result.current.update.mutateAsync({
            commentId: 1,
            content: ` ${content} `,
          });
        }
      });
      if (action === '등록') {
        expect(createInquiryCommentAPI).toHaveBeenCalledExactlyOnceWith(10, {
          parentId: null,
          content,
        });
      } else {
        expect(updateInquiryCommentAPI).toHaveBeenCalledExactlyOnceWith(10, 1, {
          content,
        });
      }
    }
  );
});

test.each([null, 2])(
  '댓글과 대댓글 등록 후 최신 상태를 확인해 답변 완료로 갱신한다 (parentId: %s)',
  async (parentId) => {
    const { result, client } = renderMutations();
    await act(async () => {
      await result.current.create.mutateAsync({
        parentId,
        content: ' 네 ',
      });
    });
    expect(createInquiryCommentAPI).toHaveBeenCalledExactlyOnceWith(10, {
      parentId,
      content: '네',
    });
    expect(updateAdminInquiryStatusAPI).toHaveBeenCalledExactlyOnceWith(10, {
      status: 'COMPLETED',
    });
    expect(
      client.getQueryState(['inquiries', { page: 0 }])?.isInvalidated
    ).toBe(true);
  }
);

test('이미 답변 완료이면 상태 변경 요청을 생략한다', async () => {
  vi.mocked(getAdminInquiryDetailAPI).mockResolvedValue({
    status: 'COMPLETED',
  } as InquiryDetail);
  const { result } = renderMutations();
  await act(async () => {
    await result.current.create.mutateAsync({
      parentId: null,
      content: '안내 답변',
    });
  });
  expect(updateAdminInquiryStatusAPI).not.toHaveBeenCalled();
});

test('등록 성공 후 상태 변경에 실패하면 중복 등록 없이 부분 실패를 안내한다', async () => {
  vi.mocked(updateAdminInquiryStatusAPI).mockRejectedValue(
    new Error('상태 변경 실패')
  );
  const { result } = renderMutations();
  await act(async () => {
    await result.current.create.mutateAsync({
      parentId: null,
      content: '안내 답변',
    });
  });
  expect(createInquiryCommentAPI).toHaveBeenCalledTimes(1);
  expect(toast.error).toHaveBeenCalledWith(
    expect.stringContaining('댓글은 등록되었지만')
  );
  await waitFor(() => expect(result.current.create.isSuccess).toBe(true));
});

test('등록이 실패하면 답변 상태를 변경하지 않는다', async () => {
  vi.mocked(createInquiryCommentAPI).mockRejectedValue(new Error('등록 실패'));
  const { result } = renderMutations();
  await act(async () => {
    await expect(
      result.current.create.mutateAsync({
        parentId: null,
        content: '안내 답변',
      })
    ).rejects.toThrow('등록 실패');
  });
  expect(getAdminInquiryDetailAPI).not.toHaveBeenCalled();
  expect(updateAdminInquiryStatusAPI).not.toHaveBeenCalled();
});

test('마지막 답변 삭제 중 새 답변을 등록해도 상태 갱신을 마친 뒤 순서대로 실행한다', async () => {
  let status: InquiryStatus = 'COMPLETED';
  let replies = 1;
  let finishPendingUpdate!: () => void;
  const pendingUpdate = new Promise<void>((resolve) => {
    finishPendingUpdate = resolve;
  });
  vi.mocked(getAdminInquiryDetailAPI).mockImplementation(
    async () => ({ status }) as InquiryDetail
  );
  vi.mocked(deleteInquiryCommentAPI).mockImplementation(async () => {
    replies -= 1;
    return { ...reply, isDeleted: true, parentId: null };
  });
  vi.mocked(createInquiryCommentAPI).mockImplementation(async () => {
    replies += 1;
    return { ...reply, id: 2, parentId: null };
  });
  vi.mocked(updateAdminInquiryStatusAPI).mockImplementation(
    async (_, request) => {
      if (request.status === 'PENDING') await pendingUpdate;
      status = request.status;
      return { inquiryId: 10 };
    }
  );
  const { result } = renderMutations();
  let deletion!: Promise<unknown>;
  let creation!: Promise<unknown>;
  act(() => {
    deletion = result.current.delete.mutateAsync(1);
  });
  await waitFor(() =>
    expect(updateAdminInquiryStatusAPI).toHaveBeenCalledWith(10, {
      status: 'PENDING',
    })
  );
  act(() => {
    creation = result.current.create.mutateAsync({
      parentId: null,
      content: '새로운 답변',
    });
  });
  await waitFor(() => expect(result.current.create.isPaused).toBe(true));
  expect(createInquiryCommentAPI).not.toHaveBeenCalled();
  await act(async () => {
    finishPendingUpdate();
    await Promise.all([deletion, creation]);
  });
  expect(replies).toBe(1);
  expect(status).toBe('COMPLETED');
  expect(updateAdminInquiryStatusAPI).toHaveBeenNthCalledWith(2, 10, {
    status: 'COMPLETED',
  });
});
