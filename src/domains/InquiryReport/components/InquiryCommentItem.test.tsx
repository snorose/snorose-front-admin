import { MemoryRouter } from 'react-router-dom';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';

import type { InquiryComment } from '@/shared/types';

import { getUserDetailAPI } from '@/apis';

import InquiryCommentItem from './InquiryCommentItem';

vi.mock('@/apis', () => ({ getUserDetailAPI: vi.fn() }));

const comment: InquiryComment = {
  id: 1,
  postId: 123,
  encryptedUserId: 'comment-author-id',
  userDisplay: '댓글 작성자',
  userRoleId: 2,
  isWriter: false,
  isWriterWithdrawn: false,
  content: '댓글 내용',
  createdAt: '2026-01-01T00:00:00',
  updatedAt: null,
  isVisible: true,
  isUpdated: false,
  isDeleted: false,
  children: [],
};

function renderComment(
  value = comment,
  disabled = false,
  editingValue?: string
) {
  const onReplyStart = vi.fn();
  const onEditSubmit = vi.fn();
  render(
    <MemoryRouter>
      <ul>
        <InquiryCommentItem
          disabled={disabled}
          comment={value}
          depth={0}
          editingCommentId={editingValue === undefined ? null : value.id}
          editingCommentValue={editingValue ?? ''}
          replyParentId={null}
          onEditStart={vi.fn()}
          onEditCancel={vi.fn()}
          onEditSubmit={onEditSubmit}
          onDelete={vi.fn()}
          onReplyStart={onReplyStart}
          onEditingValueChange={vi.fn()}
        />
      </ul>
    </MemoryRouter>
  );
  return { onReplyStart, onEditSubmit };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getUserDetailAPI).mockImplementation(async (encryptedUserId) => ({
    encryptedUserId,
    loginId: 'author',
    userName: '김송이',
    email: 'author@example.com',
    nickname: '작성자',
    userRoleId: 2,
    studentNumber: '20260000',
    major: '컴퓨터과학',
    birthday: '2000-01-01',
    pointBalance: 10,
    createdAt: comment.createdAt,
    authenticatedAt: null,
    totalWarningCount: 0,
    isBlacklist: false,
    blacklistStartDate: null,
    blacklistEndDate: null,
  }));
});

test.each([
  ['댓글 작성자', 'comment-author-id'],
  ['대댓글 작성자', 'reply-author-id'],
])(
  '%s는 해당 작성자의 암호화 ID로 조회하고 답글 작성을 시작하지 않는다',
  async (displayName, encryptedUserId) => {
    const user = userEvent.setup();
    const { onReplyStart } = renderComment({
      ...comment,
      children: [
        {
          ...comment,
          id: 2,
          userDisplay: '대댓글 작성자',
          encryptedUserId: 'reply-author-id',
        },
      ],
    });
    await user.click(screen.getByRole('button', { name: displayName }));
    expect(getUserDetailAPI).not.toHaveBeenCalled();
    await user.click(screen.getByRole('menuitem', { name: '회원 정보' }));
    expect(
      await screen.findByRole('dialog', { name: '회원 정보' })
    ).toBeInTheDocument();
    expect(getUserDetailAPI).toHaveBeenCalledWith(encryptedUserId);
    expect(onReplyStart).not.toHaveBeenCalled();
  }
);

test('암호화 ID가 없으면 userId나 표시명으로 회원을 추정하지 않는다', () => {
  renderComment({ ...comment, encryptedUserId: undefined, userId: '42' });
  expect(screen.getByText(comment.userDisplay)).toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: comment.userDisplay })
  ).not.toBeInTheDocument();
  expect(getUserDetailAPI).not.toHaveBeenCalled();
});

test('탈퇴한 댓글 작성자는 ID가 있어도 탈퇴 배지만 표시한다', () => {
  renderComment({ ...comment, isWriterWithdrawn: true });
  expect(screen.getByText('탈퇴')).toBeInTheDocument();
  expect(screen.queryByText(comment.userDisplay)).not.toBeInTheDocument();
  expect(getUserDetailAPI).not.toHaveBeenCalled();
});

test('다른 관리자의 답변도 관리자 배지를 표시하고 수정·삭제 메뉴는 제공하지 않는다', () => {
  renderComment({ ...comment, userRoleId: 4, isWriter: false });
  expect(screen.getByText('관리자', { exact: true })).toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: /댓글 메뉴 열기$/ })
  ).not.toBeInTheDocument();
});

test('댓글 작성자 본인 여부만으로 일반 회원을 관리자로 표시하지 않는다', () => {
  renderComment({ ...comment, userRoleId: 2, isWriter: true });
  expect(screen.queryByText('관리자', { exact: true })).not.toBeInTheDocument();
});

test.each([
  ['빈 값', '', false],
  ['공백', ' \n\t ', false],
  ['1자', '가', true],
  ['4자에 앞뒤 공백 추가', '  가나다라  ', true],
  ['1000자', '가'.repeat(1000), true],
] as const)(
  '%s 댓글 수정은 공백이 아닌 내용이 있으면 저장한다',
  async (_, content, enabled) => {
    const { onEditSubmit } = renderComment(
      { ...comment, isWriter: true },
      false,
      content
    );
    const input = screen.getByRole('textbox', { name: '댓글 수정' });
    const save = screen.getByRole('button', { name: '저장' });
    expect(input).not.toHaveAttribute('minlength');
    expect(input).not.toHaveAttribute('maxlength');
    expect(input).toHaveValue(content);
    if (enabled) expect(save).toBeEnabled();
    else expect(save).toBeDisabled();
    await userEvent.setup().click(save);
    if (enabled)
      expect(onEditSubmit).toHaveBeenCalledExactlyOnceWith(comment.id);
    else expect(onEditSubmit).not.toHaveBeenCalled();
  }
);

test('댓글 처리 중에는 본문과 대댓글의 관리 메뉴 및 답글 버튼을 잠근다', async () => {
  const { onReplyStart } = renderComment(
    {
      ...comment,
      isWriter: true,
      children: [
        { ...comment, id: 2, isWriter: true, userDisplay: '대댓글 작성자' },
      ],
    },
    true
  );
  for (const button of screen.getAllByRole('button', {
    name: /댓글 메뉴 열기$/,
  })) {
    expect(button).toBeDisabled();
  }
  const replyButton = screen.getByRole('button', {
    name: /댓글에 대댓글 작성$/,
  });
  expect(replyButton).toBeDisabled();
  await userEvent.setup().click(replyButton);
  expect(onReplyStart).not.toHaveBeenCalled();
});
