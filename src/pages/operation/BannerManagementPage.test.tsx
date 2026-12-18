import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from 'vitest';

import BannerManagementPage from './BannerManagementPage';

vi.mock('sonner', () => ({
  toast: { info: vi.fn(), success: vi.fn(), error: vi.fn() },
}));

beforeAll(() => {
  // 목 데이터의 진행중/예약/종료 판정이 실행 시점에 따라 바뀌지 않도록 기준 시각을 고정한다.
  vi.useFakeTimers({ toFake: ['Date'] });
  // 종료 처리 시각이 분 단위로 저장돼도 '현재 > 종료일시'가 되도록 초 단위를 둔다.
  vi.setSystemTime(new Date('2026-12-18T12:00:30'));

  HTMLElement.prototype.hasPointerCapture = () => false;
  HTMLElement.prototype.setPointerCapture = () => undefined;
  HTMLElement.prototype.releasePointerCapture = () => undefined;
  HTMLElement.prototype.scrollIntoView = () => undefined;
});

beforeEach(() => {
  vi.clearAllMocks();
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

function getActiveTitles() {
  return within(getActiveSection())
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[3].textContent);
}

function getActiveOrderOf(title: string) {
  return within(getRowByTitle(getActiveSection(), title)).getAllByRole(
    'cell'
  )[1];
}

/** 원본 행을 대상 행 위로 드래그한다. grab이 true면 그립 핸들을 먼저 누른다. */
function dragRow(fromTitle: string, toTitle: string, { grab = true } = {}) {
  const section = getActiveSection();
  const fromRow = getRowByTitle(section, fromTitle);
  const toRow = getRowByTitle(section, toTitle);

  if (grab) {
    fireEvent.mouseDown(
      within(fromRow).getByRole('button', {
        name: `${fromTitle} 순서 이동 핸들`,
      })
    );
  }
  fireEvent.dragStart(fromRow);
  fireEvent.dragOver(toRow);
  fireEvent.drop(toRow);
  fireEvent.dragEnd(fromRow);
}

const INITIAL_ACTIVE_TITLES = [
  '스노로즈 상시 안내 배너',
  '2028 신학기 이벤트 배너',
  '2026~2027 커뮤니티 가이드 배너',
  '2028 여름 시험기간 응원 배너',
];
const ORDER_CHANGED_MESSAGE = '순서가 변경되었습니다. 저장하시겠습니까?';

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

  test('그립 핸들을 잡지 않고 행만 드래그하면 순서가 바뀌지 않는다', () => {
    render(<BannerManagementPage />);

    dragRow('2026~2027 커뮤니티 가이드 배너', '스노로즈 상시 안내 배너', {
      grab: false,
    });

    expect(screen.queryByText(ORDER_CHANGED_MESSAGE)).not.toBeInTheDocument();
    expect(getActiveTitles()).toEqual(INITIAL_ACTIVE_TITLES);
  });

  test('그립 핸들로 순서를 바꾸면 확인 바가 나타나고, 취소하면 이전 순서로 되돌아간다', async () => {
    const user = userEvent.setup();
    render(<BannerManagementPage />);

    dragRow('2026~2027 커뮤니티 가이드 배너', '스노로즈 상시 안내 배너');

    expect(screen.getByText(ORDER_CHANGED_MESSAGE)).toBeInTheDocument();
    expect(getActiveTitles()[0]).toBe('2026~2027 커뮤니티 가이드 배너');
    expect(
      getActiveOrderOf('2026~2027 커뮤니티 가이드 배너')
    ).toHaveTextContent('1');

    await user.click(
      within(screen.getByRole('status')).getByRole('button', { name: '취소' })
    );

    expect(screen.queryByText(ORDER_CHANGED_MESSAGE)).not.toBeInTheDocument();
    expect(getActiveTitles()).toEqual(INITIAL_ACTIVE_TITLES);
  });

  test('그립 핸들로 순서를 바꾸고 확인하면 변경된 순서와 노출 순서 번호가 유지된다', async () => {
    const user = userEvent.setup();
    render(<BannerManagementPage />);

    dragRow('2026~2027 커뮤니티 가이드 배너', '스노로즈 상시 안내 배너');
    await user.click(
      within(screen.getByRole('status')).getByRole('button', { name: '확인' })
    );

    expect(screen.queryByText(ORDER_CHANGED_MESSAGE)).not.toBeInTheDocument();
    expect(getActiveTitles()[0]).toBe('2026~2027 커뮤니티 가이드 배너');
    expect(
      getActiveOrderOf('2026~2027 커뮤니티 가이드 배너')
    ).toHaveTextContent('1');
    expect(getActiveOrderOf('스노로즈 상시 안내 배너')).toHaveTextContent('2');
  });

  test('진행중 배너를 종료하면 종료 · 취소 그룹으로 이동하고 상태가 종료로 바뀐다', async () => {
    const user = userEvent.setup();
    render(<BannerManagementPage />);

    await user.click(
      screen.getByRole('button', {
        name: '스노로즈 상시 안내 배너 배너 메뉴 열기',
      })
    );
    await user.click(await screen.findByRole('menuitem', { name: '종료' }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('배너를 종료할까요?')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: '종료' }));

    expect(screen.getByText('진행중 · 예약 (3)')).toBeInTheDocument();
    expect(screen.getByText('종료 · 취소 (4)')).toBeInTheDocument();
    const endedRow = getRowByTitle(
      getClosedSection(),
      '스노로즈 상시 안내 배너'
    );
    expect(within(endedRow).getByText('종료')).toBeInTheDocument();
  });

  test('예약 배너를 취소하면 게시 기간을 유지한 채 종료 · 취소 그룹으로 이동하고 상태가 취소로 바뀐다', async () => {
    const user = userEvent.setup();
    render(<BannerManagementPage />);

    await user.click(
      screen.getByRole('button', {
        name: '2028 신학기 이벤트 배너 배너 메뉴 열기',
      })
    );
    await user.click(await screen.findByRole('menuitem', { name: '취소' }));

    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText('예약 배너를 취소할까요?')
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: '취소 처리' }));

    expect(screen.getByText('진행중 · 예약 (3)')).toBeInTheDocument();
    const cancelledRow = getRowByTitle(
      getClosedSection(),
      '2028 신학기 이벤트 배너'
    );
    expect(within(cancelledRow).getByText('취소')).toBeInTheDocument();
    expect(
      within(cancelledRow).getByText('2028-03-01 ~ 2028-03-31')
    ).toBeInTheDocument();
  });

  test('종료·취소 배너를 삭제하면 목록에서 제거된다', async () => {
    const user = userEvent.setup();
    render(<BannerManagementPage />);

    const endedRow = getRowByTitle(getClosedSection(), '2025 축제 안내 배너');
    await user.click(within(endedRow).getByRole('button', { name: '삭제' }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('배너를 삭제할까요?')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: '삭제' }));

    expect(screen.getByText('종료 · 취소 (2)')).toBeInTheDocument();
    expect(screen.queryByText('2025 축제 안내 배너')).not.toBeInTheDocument();
  });

  test('새 배너를 무기한으로 등록하고 맨 앞을 선택하면 진행중 1번으로 추가된다', async () => {
    const user = userEvent.setup();
    render(<BannerManagementPage />);

    await user.click(screen.getByRole('button', { name: '새 배너 등록' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(
      within(dialog).getByLabelText(/배너명/),
      '겨울 이벤트 배너'
    );
    await user.click(within(dialog).getByRole('button', { name: '무기한' }));

    expect(
      within(dialog).getByText('종료일 없이 계속 게시됩니다')
    ).toBeInTheDocument();
    const orderGroup = within(dialog).getByRole('radiogroup', {
      name: '노출 순서 선택',
    });
    expect(
      within(orderGroup)
        .getAllByRole('radio')
        .map((radio) => radio.textContent)
    ).toEqual([
      expect.stringContaining('맨 앞'),
      expect.stringContaining('2번째'),
      expect.stringContaining('3번째 (맨 뒤)'),
    ]);
    await user.click(within(orderGroup).getByRole('radio', { name: /맨 앞/ }));
    await user.click(
      within(dialog).getByRole('button', { name: '저장 후 반영' })
    );

    expect(toast.success).toHaveBeenCalledWith('배너가 등록되었습니다.');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('진행중 · 예약 (5)')).toBeInTheDocument();
    expect(getActiveTitles()[0]).toBe('겨울 이벤트 배너');
    expect(getActiveOrderOf('겨울 이벤트 배너')).toHaveTextContent('1');
    expect(getActiveOrderOf('스노로즈 상시 안내 배너')).toHaveTextContent('2');
  });

  test('게시 기간을 미래로 설정하면 노출 순서 대신 예약 안내 문구를 표시한다', async () => {
    const user = userEvent.setup();
    render(<BannerManagementPage />);

    await user.click(screen.getByRole('button', { name: '새 배너 등록' }));
    const dialog = await screen.findByRole('dialog');

    expect(
      within(dialog).getByRole('radiogroup', { name: '노출 순서 선택' })
    ).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: '시작일시' }));
    await user.click(await screen.findByRole('button', { name: /12월 20일/ }));
    await user.click(within(dialog).getByRole('button', { name: '종료일시' }));
    await user.click(await screen.findByRole('button', { name: /12월 25일/ }));

    expect(
      within(dialog).getByText(
        '게시 시작 후 관리 화면에서 순서를 조정할 수 있어요'
      )
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByRole('radiogroup', { name: '노출 순서 선택' })
    ).not.toBeInTheDocument();
  });

  test('링크 URL에 프로토콜이 없으면 에러 토스트를 띄우고 모달을 유지한다', async () => {
    const user = userEvent.setup();
    render(<BannerManagementPage />);

    await user.click(screen.getByRole('button', { name: '새 배너 등록' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/배너명/), '링크 배너');
    await user.click(within(dialog).getByRole('button', { name: '무기한' }));
    await user.type(within(dialog).getByLabelText(/링크 URL/), 'naver.com');
    await user.click(
      within(dialog).getByRole('button', { name: '저장 후 반영' })
    );

    expect(toast.error).toHaveBeenCalledWith(
      '링크 URL은 http:// 또는 https://로 시작해야 합니다.'
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('진행중 · 예약 (4)')).toBeInTheDocument();
  });

  test('수정 모달에서 취소하면 기존 배너명이 유지되고, 저장하면 변경이 반영된다', async () => {
    const user = userEvent.setup();
    render(<BannerManagementPage />);

    const openEditDialog = async () => {
      await user.click(
        screen.getByRole('button', {
          name: '스노로즈 상시 안내 배너 배너 메뉴 열기',
        })
      );
      await user.click(await screen.findByRole('menuitem', { name: '수정' }));
      return screen.findByRole('dialog');
    };

    let dialog = await openEditDialog();
    expect(within(dialog).getByText('배너 수정')).toBeInTheDocument();
    let titleInput = within(dialog).getByLabelText(/배너명/);
    await user.clear(titleInput);
    await user.type(titleInput, '바뀌면 안 되는 배너명');
    await user.click(within(dialog).getByRole('button', { name: '취소' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(getActiveTitles()).toContain('스노로즈 상시 안내 배너');
    expect(screen.queryByText('바뀌면 안 되는 배너명')).not.toBeInTheDocument();

    dialog = await openEditDialog();
    titleInput = within(dialog).getByLabelText(/배너명/);
    expect(titleInput).toHaveValue('스노로즈 상시 안내 배너');
    await user.clear(titleInput);
    await user.type(titleInput, '스노로즈 상시 안내 배너 (수정)');
    await user.click(
      within(dialog).getByRole('button', { name: '저장 후 반영' })
    );

    expect(toast.success).toHaveBeenCalledWith('배너가 수정되었습니다.');
    expect(getActiveTitles()[0]).toBe('스노로즈 상시 안내 배너 (수정)');
  });

  test('취소된 예약 배너를 복구하면 원래 게시 기간으로 진행중 · 예약 목록에 예약 상태로 돌아온다', async () => {
    const user = userEvent.setup();
    render(<BannerManagementPage />);

    const cancelledTitle = '2028 가을 이벤트 배너 (취소)';
    await user.click(
      within(getRowByTitle(getClosedSection(), cancelledTitle)).getByRole(
        'button',
        { name: '복구' }
      )
    );
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('배너 복구')).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        '게시 시작 후 관리 화면에서 순서를 조정할 수 있어요'
      )
    ).toBeInTheDocument();
    await user.click(
      within(dialog).getByRole('button', { name: '저장 후 반영' })
    );

    expect(toast.success).toHaveBeenCalledWith('배너가 복구되었습니다.');
    expect(screen.getByText('진행중 · 예약 (5)')).toBeInTheDocument();
    expect(screen.getByText('종료 · 취소 (2)')).toBeInTheDocument();
    const restoredRow = getRowByTitle(getActiveSection(), cancelledTitle);
    expect(within(restoredRow).getByText('예약')).toBeInTheDocument();
    expect(
      within(restoredRow).getByText('2028-09-01 ~ 2028-09-30')
    ).toBeInTheDocument();
  });
});
