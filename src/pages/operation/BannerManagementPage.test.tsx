import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';

import BannerManagementPage from './BannerManagementPage';

vi.mock('sonner', () => ({ toast: { info: vi.fn() } }));

beforeAll(() => {
  // 목 데이터의 진행중/예약/종료 판정이 실행 시점에 따라 바뀌지 않도록 기준 시각을 고정한다.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-18T12:00:00'));

  HTMLElement.prototype.hasPointerCapture = () => false;
  HTMLElement.prototype.setPointerCapture = () => undefined;
  HTMLElement.prototype.releasePointerCapture = () => undefined;
  HTMLElement.prototype.scrollIntoView = () => undefined;
});

afterAll(() => {
  vi.useRealTimers();
});

function getActiveSection() {
  return screen.getByRole('region', { name: '진행중 · 예약 배너' });
}

function getClosedSection() {
  return screen.getByRole('region', { name: '종료 · 취소 배너' });
}

function getRowByTitle(section: HTMLElement, title: string) {
  const row = within(section).getByText(title).closest('tr');

  if (!row) {
    throw new Error(`${title} 행을 찾지 못했습니다.`);
  }

  return row;
}

describe('BannerManagementPage', () => {
  test('헤더, 등록 버튼, 진행중·예약 및 종료·취소 그룹을 표시한다', () => {
    render(<BannerManagementPage />);

    expect(
      screen.getByRole('heading', { level: 1, name: '배너 관리' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: '새 배너 등록' })
    ).toBeInTheDocument();
    expect(screen.getByText('진행중 · 예약 (4)')).toBeInTheDocument();
    expect(screen.getByText('종료 · 취소 (3)')).toBeInTheDocument();
  });

  test('진행중 배너 사이에 예약 배너가 있어도 진행중 노출 순서는 1, 2로 이어지고 예약 배너는 —로 표시한다', () => {
    render(<BannerManagementPage />);

    const section = getActiveSection();
    const orderOf = (title: string) =>
      within(getRowByTitle(section, title)).getAllByRole('cell')[1];

    expect(orderOf('스노로즈 상시 안내 배너')).toHaveTextContent('1');
    expect(orderOf('2028 신학기 이벤트 배너')).toHaveTextContent('—');
    expect(orderOf('2026~2027 커뮤니티 가이드 배너')).toHaveTextContent('2');
    expect(orderOf('2028 여름 시험기간 응원 배너')).toHaveTextContent('—');
  });

  test('진행중 배너 메뉴에는 수정·종료가, 예약 배너 메뉴에는 수정·취소가 표시된다', async () => {
    const user = userEvent.setup();
    render(<BannerManagementPage />);

    await user.click(
      screen.getByRole('button', {
        name: '스노로즈 상시 안내 배너 배너 메뉴 열기',
      })
    );
    let menu = await screen.findByRole('menu');
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((item) => item.textContent)
    ).toEqual(['수정', '종료']);
    await user.keyboard('{Escape}');

    await user.click(
      screen.getByRole('button', {
        name: '2028 신학기 이벤트 배너 배너 메뉴 열기',
      })
    );
    menu = await screen.findByRole('menu');
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((item) => item.textContent)
    ).toEqual(['수정', '취소']);
  });

  test('종료·취소 그룹은 종료와 취소 배지를 구분하고 수정·복구·삭제 버튼을 노출한다', () => {
    render(<BannerManagementPage />);

    const section = getClosedSection();
    const endedRow = getRowByTitle(section, '2025 축제 안내 배너');
    const cancelledRow = getRowByTitle(section, '2028 가을 이벤트 배너 (취소)');

    expect(within(endedRow).getByText('종료')).toBeInTheDocument();
    expect(within(cancelledRow).getByText('취소')).toBeInTheDocument();
    expect(
      within(cancelledRow).getByText('2028-09-01 ~ 2028-09-30')
    ).toBeInTheDocument();

    expect(
      within(section).getAllByRole('button', { name: '수정' })
    ).toHaveLength(3);
    expect(
      within(section).getAllByRole('button', { name: '복구' })
    ).toHaveLength(3);
    expect(
      within(section).getAllByRole('button', { name: '삭제' })
    ).toHaveLength(3);
  });
});
