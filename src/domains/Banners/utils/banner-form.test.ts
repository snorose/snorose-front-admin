import { describe, expect, test } from 'vitest';

import type { BannerFormValues, BannerItem } from '../types';
import {
  getActiveDisplayOrderMap,
  getBannerStatus,
  partitionBanners,
} from './banner';
import {
  createBannerFormValues,
  getBannerOrderOptions,
  getDraftBannerStatus,
  saveBannerFromForm,
  toDateTimeInputValue,
  validateBannerForm,
} from './banner-form';

const NOW = new Date(2026, 11, 18, 12, 0, 30);
const NOW_TEXT = '2026-12-18 12:00';

function createBanner(overrides: Partial<BannerItem> = {}): BannerItem {
  return {
    id: 1,
    title: '테스트 배너',
    startAt: '2026-01-01 00:00',
    endAt: '2027-12-31 23:59',
    isIndefinite: false,
    linkUrl: 'https://example.com',
    openInNewTab: false,
    imageUrl: 'https://example.com/banner.png',
    imageFileName: 'banner.png',
    displayOrder: 1,
    cancelledAt: null,
    createdAt: '2025-12-01 00:00',
    updatedAt: '2025-12-01 00:00',
    ...overrides,
  };
}

function createValues(
  overrides: Partial<BannerFormValues> = {}
): BannerFormValues {
  return {
    title: '새 배너',
    startAt: '2026-12-01T00:00',
    endAt: '2027-01-31T23:59',
    isIndefinite: false,
    activePositionIndex: 0,
    linkUrl: '',
    openInNewTab: false,
    imageUrl: 'https://example.com/new.png',
    imageFileName: 'new.png',
    ...overrides,
  };
}

const ACTIVE_1 = createBanner({ id: 1, title: 'A1', displayOrder: 1 });
const RESERVED_1 = createBanner({
  id: 2,
  title: 'R1',
  displayOrder: 2,
  startAt: '2028-03-01 00:00',
  endAt: '2028-03-31 23:59',
});
const ACTIVE_2 = createBanner({ id: 3, title: 'A2', displayOrder: 3 });
const ENDED_1 = createBanner({
  id: 4,
  title: 'E1',
  displayOrder: 4,
  startAt: '2025-05-01 00:00',
  endAt: '2025-05-31 23:59',
});
const CANCELLED_1 = createBanner({
  id: 5,
  title: 'C1',
  displayOrder: 5,
  startAt: '2028-09-01 00:00',
  endAt: '2028-09-30 23:59',
  cancelledAt: '2026-12-01 15:20',
});
const BANNERS = [ACTIVE_1, RESERVED_1, ACTIVE_2, ENDED_1, CANCELLED_1];
const ACTIVE_AND_RESERVED = [ACTIVE_1, RESERVED_1, ACTIVE_2];

function getOpenOrderIds(banners: BannerItem[]): number[] {
  return partitionBanners(banners, NOW).activeAndReserved.map(({ id }) => id);
}

function findBanner(banners: BannerItem[], id: number): BannerItem {
  const banner = banners.find((item) => item.id === id);
  if (!banner) throw new Error(`배너 ${id}가 없습니다.`);
  return banner;
}

describe('toDateTimeInputValue', () => {
  test.each([
    ['2026-01-01 09:30', '2026-01-01T09:30'],
    ['2026-01-01T09:30', '2026-01-01T09:30'],
    ['', ''],
    [null, ''],
  ])('%s → %s', (value, expected) => {
    expect(toDateTimeInputValue(value)).toBe(expected);
  });
});

describe('createBannerFormValues', () => {
  test('등록 모드는 빈 값과 맨 뒤 위치로 시작한다', () => {
    const values = createBannerFormValues(
      'create',
      null,
      ACTIVE_AND_RESERVED,
      NOW
    );

    expect(values.title).toBe('');
    expect(values.startAt).toBe('');
    expect(values.activePositionIndex).toBe(2);
  });

  test('진행중 배너 수정은 진행중 배너 중 자기 위치로 시작한다', () => {
    const values = createBannerFormValues(
      'edit',
      ACTIVE_2,
      ACTIVE_AND_RESERVED,
      NOW
    );

    expect(values.title).toBe('A2');
    expect(values.startAt).toBe('2026-01-01T00:00');
    expect(values.activePositionIndex).toBe(1);
  });

  test('복구는 기존 값을 복사하고 맨 뒤 위치로 시작한다', () => {
    const values = createBannerFormValues(
      'restore',
      ENDED_1,
      ACTIVE_AND_RESERVED,
      NOW
    );

    expect(values.endAt).toBe('2025-05-31T23:59');
    expect(values.activePositionIndex).toBe(2);
  });
});

describe('getDraftBannerStatus', () => {
  test.each([
    ['무기한', { startAt: '', endAt: '', isIndefinite: true }, 'active'],
    [
      '진행중',
      { startAt: '2026-12-01T00:00', endAt: '2027-01-01T00:00' },
      'active',
    ],
    [
      '예약',
      { startAt: '2028-01-01T00:00', endAt: '2028-02-01T00:00' },
      'reserved',
    ],
    [
      '종료',
      { startAt: '2025-01-01T00:00', endAt: '2025-02-01T00:00' },
      'ended',
    ],
    ['미입력', { startAt: '2026-12-01T00:00', endAt: '' }, 'incomplete'],
    ['잘못된 값', { startAt: 'abc', endAt: 'def' }, 'incomplete'],
  ])('%s', (_, values, expected) => {
    expect(getDraftBannerStatus({ isIndefinite: false, ...values }, NOW)).toBe(
      expected
    );
  });
});

describe('getBannerOrderOptions', () => {
  test('진행중 배너가 없으면 빈 배열이다', () => {
    expect(getBannerOrderOptions([RESERVED_1], undefined, NOW)).toEqual([]);
  });

  test('진행중 배너가 1개면 앞/뒤 두 선택지다', () => {
    expect(getBannerOrderOptions([ACTIVE_1], undefined, NOW)).toEqual([
      {
        index: 0,
        orderNumber: 1,
        label: '맨 앞',
        description: '"A1" 앞에 표시',
      },
      {
        index: 1,
        orderNumber: 2,
        label: '2번째 (맨 뒤)',
        description: '"A1" 뒤에 표시',
      },
    ]);
  });

  test('예약 배너는 빼고 진행중 배너 기준으로 선택지를 만든다', () => {
    const options = getBannerOrderOptions(ACTIVE_AND_RESERVED, undefined, NOW);

    expect(options.map(({ label }) => label)).toEqual([
      '맨 앞',
      '2번째',
      '3번째 (맨 뒤)',
    ]);
    expect(options.map(({ description }) => description)).toEqual([
      '"A1" 앞에 표시',
      '"A1" 뒤에 표시',
      '"A2" 뒤에 표시',
    ]);
  });

  test('수정 중인 배너는 선택지 기준에서 제외한다', () => {
    const options = getBannerOrderOptions(ACTIVE_AND_RESERVED, 1, NOW);

    expect(options.map(({ description }) => description)).toEqual([
      '"A2" 앞에 표시',
      '"A2" 뒤에 표시',
    ]);
  });
});

describe('validateBannerForm', () => {
  test('배너명이 비어 있으면 막는다', () => {
    expect(
      validateBannerForm(createValues({ title: '  ' }), 'create', NOW)
    ).toBe('배너명을 입력해 주세요.');
  });

  test('기간이 비어 있으면 막는다', () => {
    expect(validateBannerForm(createValues({ endAt: '' }), 'create', NOW)).toBe(
      '게시 시작일시와 종료일시를 모두 입력해 주세요.'
    );
  });

  test('종료일시가 시작일시보다 이르거나 같으면 막는다', () => {
    const values = createValues({
      startAt: '2027-01-01T00:00',
      endAt: '2027-01-01T00:00',
    });
    expect(validateBannerForm(values, 'create', NOW)).toBe(
      '게시 종료일시는 시작일시보다 이후여야 합니다.'
    );
  });

  test.each(['create', 'restore'] as const)(
    '%s 모드는 이미 끝난 기간을 막는다',
    (mode) => {
      const values = createValues({
        startAt: '2025-01-01T00:00',
        endAt: '2025-02-01T00:00',
      });
      expect(validateBannerForm(values, mode, NOW)).toBe(
        '게시 종료일시는 현재 시각 이후로 설정해 주세요.'
      );
    }
  );

  test('edit 모드는 종료된 배너의 과거 기간을 그대로 저장할 수 있다', () => {
    const values = createValues({
      startAt: '2025-01-01T00:00',
      endAt: '2025-02-01T00:00',
    });
    expect(validateBannerForm(values, 'edit', NOW)).toBeNull();
  });

  test('링크 URL은 http(s)로 시작해야 한다', () => {
    expect(
      validateBannerForm(
        createValues({ linkUrl: 'snorose.com' }),
        'create',
        NOW
      )
    ).toBe('링크 URL은 http:// 또는 https://로 시작해야 합니다.');
    expect(
      validateBannerForm(
        createValues({ linkUrl: 'HTTPS://snorose.com' }),
        'create',
        NOW
      )
    ).toBeNull();
  });

  test('무기한은 기간 없이 통과한다', () => {
    const values = createValues({ startAt: '', endAt: '', isIndefinite: true });
    expect(validateBannerForm(values, 'create', NOW)).toBeNull();
  });
});

describe('saveBannerFromForm - create', () => {
  test.each([
    [0, [6, 1, 2, 3]],
    [1, [1, 6, 2, 3]],
    [2, [1, 2, 3, 6]],
  ])(
    '진행중 배너를 위치 %i에 넣으면 순서가 %j가 된다',
    (activePositionIndex, expectedIds) => {
      const result = saveBannerFromForm(
        BANNERS,
        createValues({ activePositionIndex }),
        'create',
        null,
        NOW
      );

      expect(getOpenOrderIds(result)).toEqual(expectedIds);
      expect(
        partitionBanners(result, NOW).activeAndReserved.map(
          ({ displayOrder }) => displayOrder
        )
      ).toEqual([1, 2, 3, 4]);
    }
  );

  test('새 배너는 최대 id + 1, 기간은 공백 구분으로 저장한다', () => {
    const result = saveBannerFromForm(
      BANNERS,
      createValues(),
      'create',
      null,
      NOW
    );
    const saved = findBanner(result, 6);

    expect(saved.startAt).toBe('2026-12-01 00:00');
    expect(saved.endAt).toBe('2027-01-31 23:59');
    expect(saved.createdAt).toBe(NOW_TEXT);
    expect(saved.cancelledAt).toBeNull();
  });

  test('빈 목록에 등록하면 id는 1이다', () => {
    const result = saveBannerFromForm([], createValues(), 'create', null, NOW);
    expect(result.map(({ id }) => id)).toEqual([1]);
  });

  test('무기한 등록은 현재 시각부터 바로 진행중이 된다', () => {
    const result = saveBannerFromForm(
      BANNERS,
      createValues({
        startAt: '',
        endAt: '',
        isIndefinite: true,
        activePositionIndex: 2,
      }),
      'create',
      null,
      NOW
    );
    const saved = findBanner(result, 6);

    expect(saved.startAt).toBe(NOW_TEXT);
    expect(saved.endAt).toBeNull();
    expect(saved.isIndefinite).toBe(true);
    expect(getBannerStatus(saved, NOW)).toBe('active');
    expect(
      getActiveDisplayOrderMap(
        partitionBanners(result, NOW).activeAndReserved,
        NOW
      ).get(6)
    ).toBe(3);
  });

  test('예약 등록은 위치 선택과 관계없이 맨 뒤에 붙는다', () => {
    const result = saveBannerFromForm(
      BANNERS,
      createValues({
        startAt: '2028-05-01T00:00',
        endAt: '2028-05-31T23:59',
        activePositionIndex: 0,
      }),
      'create',
      null,
      NOW
    );

    expect(getOpenOrderIds(result)).toEqual([1, 2, 3, 6]);
    expect(findBanner(result, 6).displayOrder).toBe(4);
  });
});

describe('saveBannerFromForm - edit', () => {
  test('진행중 배너의 제목·링크·순서를 바꾼다', () => {
    const values = {
      ...createBannerFormValues('edit', ACTIVE_2, ACTIVE_AND_RESERVED, NOW),
      title: 'A2 수정',
      linkUrl: 'https://snorose.com/new',
      activePositionIndex: 0,
    };

    const result = saveBannerFromForm(BANNERS, values, 'edit', 3, NOW);
    const saved = findBanner(result, 3);

    expect(saved.title).toBe('A2 수정');
    expect(saved.linkUrl).toBe('https://snorose.com/new');
    expect(saved.updatedAt).toBe(NOW_TEXT);
    expect(saved.createdAt).toBe(ACTIVE_2.createdAt);
    expect(getOpenOrderIds(result)).toEqual([3, 1, 2]);
    expect(result).toHaveLength(BANNERS.length);
  });

  test('예약 배너를 수정해도 기존 위치를 유지한다', () => {
    const values = {
      ...createBannerFormValues('edit', RESERVED_1, ACTIVE_AND_RESERVED, NOW),
      title: 'R1 수정',
    };

    const result = saveBannerFromForm(BANNERS, values, 'edit', 2, NOW);

    expect(findBanner(result, 2).displayOrder).toBe(2);
    expect(findBanner(result, 2).title).toBe('R1 수정');
    expect(getOpenOrderIds(result)).toEqual([1, 2, 3]);
  });
});

describe('saveBannerFromForm - restore', () => {
  test('종료 배너에 새 기간을 주면 지정 위치에 진행중으로 복구된다', () => {
    const values = {
      ...createBannerFormValues('restore', ENDED_1, ACTIVE_AND_RESERVED, NOW),
      startAt: '2026-12-01T00:00',
      endAt: '2027-06-30T23:59',
      activePositionIndex: 1,
    };

    const result = saveBannerFromForm(BANNERS, values, 'restore', 4, NOW);
    const saved = findBanner(result, 4);

    expect(getBannerStatus(saved, NOW)).toBe('active');
    expect(getOpenOrderIds(result)).toEqual([1, 4, 2, 3]);
    expect(
      getActiveDisplayOrderMap(
        partitionBanners(result, NOW).activeAndReserved,
        NOW
      ).get(4)
    ).toBe(2);
  });

  test('취소 배너를 원래 기간 그대로 복구하면 취소일시가 지워지고 맨 뒤 예약이 된다', () => {
    const values = createBannerFormValues(
      'restore',
      CANCELLED_1,
      ACTIVE_AND_RESERVED,
      NOW
    );

    const result = saveBannerFromForm(BANNERS, values, 'restore', 5, NOW);
    const saved = findBanner(result, 5);

    expect(saved.cancelledAt).toBeNull();
    expect(saved.startAt).toBe(CANCELLED_1.startAt);
    expect(saved.endAt).toBe(CANCELLED_1.endAt);
    expect(getBannerStatus(saved, NOW)).toBe('reserved');
    expect(getOpenOrderIds(result)).toEqual([1, 2, 3, 5]);
    expect(saved.displayOrder).toBe(4);
  });
});
