import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, test, vi } from 'vitest';

import InquiryStatusSelect from './InquiryStatusSelect';

beforeAll(() => {
  HTMLElement.prototype.hasPointerCapture = () => false;
  HTMLElement.prototype.setPointerCapture = () => undefined;
  HTMLElement.prototype.releasePointerCapture = () => undefined;
  HTMLElement.prototype.scrollIntoView = () => undefined;
});

describe('InquiryStatusSelect', () => {
  test('댓글 처리 중에는 상태 변경을 시작할 수 없다', async () => {
    const onStatusChange = vi.fn();
    render(
      <InquiryStatusSelect
        disabled
        inquiryId={1}
        status='COMPLETED'
        title='문의 제목'
        onStatusChange={onStatusChange}
      />
    );
    const select = screen.getByRole('combobox', { name: '상태 변경' });
    expect(select).toBeDisabled();
    await userEvent.setup().click(select);
    expect(screen.queryByRole('option')).not.toBeInTheDocument();
    expect(onStatusChange).not.toHaveBeenCalled();
  });

  test('철회된 항목은 이용자 철회로 표시하고 관리자 변경 옵션에는 추가하지 않는다', async () => {
    const user = userEvent.setup();
    render(
      <InquiryStatusSelect
        inquiryId={1}
        status='WITHDRAWN'
        title='철회한 신고'
        onStatusChange={vi.fn()}
      />
    );

    expect(screen.getByText('이용자 철회')).toBeInTheDocument();
    expect(screen.queryByText('알 수 없음')).not.toBeInTheDocument();
    await user.click(screen.getByRole('combobox', { name: '상태 변경' }));
    expect(screen.getByRole('option', { name: '답변 전' })).toBeInTheDocument();
    expect(
      screen.getByRole('option', { name: '답변 완료' })
    ).toBeInTheDocument();
    expect(screen.getByRole('option', { name: '보류' })).toBeInTheDocument();
    expect(
      screen.queryByRole('option', { name: '이용자 철회' })
    ).not.toBeInTheDocument();
  });

  test.each([
    ['COMPLETED', '답변 완료', 'bg-emerald-50', 'text-emerald-700'],
    ['HOLD', '보류', 'bg-amber-50', 'text-amber-700'],
  ] as const)(
    '%s 상태를 공통 tone 배지로 표시한다',
    (status, label, background, color) => {
      render(
        <InquiryStatusSelect
          inquiryId={1}
          status={status}
          title='문의 제목'
          onStatusChange={vi.fn()}
        />
      );

      expect(screen.getByText(label)).toHaveClass(background, color);
    }
  );

  test.each([
    ['COMPLETED', '답변 완료'],
    ['HOLD', '보류'],
  ] as const)(
    '%s 선택과 확인 후 해당 상태로 변경한다',
    async (status, label) => {
      const user = userEvent.setup();
      const onStatusChange = vi.fn().mockResolvedValue(undefined);

      render(
        <InquiryStatusSelect
          inquiryId={1}
          status='PENDING'
          title='문의 제목'
          onStatusChange={onStatusChange}
        />
      );

      await user.click(screen.getByRole('combobox', { name: '상태 변경' }));
      await user.click(screen.getByRole('option', { name: label }));

      expect(
        screen.getByText(`"문의 제목" 상태를 ${label}(으)로 변경할까요?`)
      ).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: '변경' }));

      await waitFor(() => {
        expect(onStatusChange).toHaveBeenCalledWith(1, status);
      });
    }
  );
});
