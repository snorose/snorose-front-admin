import { describe, expect, test } from 'vitest';

import type { BannerItem } from '../types';
import { getBannerStatus } from './banner';
import {
  applyBannerOrder,
  cancelBanner,
  deleteBanner,
  endBanner,
  formatNowDateTime,
  reorderActiveBanners,
} from './banner-actions';

const NOW = new Date(2026, 11, 18, 18, 30, 45);
const NOW_TEXT = '2026-12-18 18:30';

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

describe('formatNowDateTime', () => {
  test('로컬 시간을 YYYY-MM-DD HH:mm으로 만든다', () => {
    expect(formatNowDateTime(NOW)).toBe(NOW_TEXT);
  });

  test('한 자리 월·일·시·분은 0으로 채운다', () => {
    expect(formatNowDateTime(new Date(2027, 0, 2, 3, 4, 5))).toBe(
      '2027-01-02 03:04'
    );
  });
});

describe('reorderActiveBanners', () => {
  const ids = [1, 2, 3, 4];

  test('뒤 항목을 앞으로 옮긴다', () => {
    expect(reorderActiveBanners(ids, 4, 2)).toEqual([1, 4, 2, 3]);
  });

  test('앞 항목을 뒤로 옮긴다', () => {
    expect(reorderActiveBanners(ids, 1, 3)).toEqual([2, 3, 1, 4]);
  });

  test('같은 ID거나 없는 ID면 원래 순서의 복사본을 반환한다', () => {
    const sameId = reorderActiveBanners(ids, 2, 2);
    const missingId = reorderActiveBanners(ids, 99, 2);

    expect(sameId).toEqual(ids);
    expect(sameId).not.toBe(ids);
    expect(missingId).toEqual(ids);
    expect(reorderActiveBanners(ids, 2, 99)).toEqual(ids);
  });

  test('원본 배열을 바꾸지 않는다', () => {
    reorderActiveBanners(ids, 4, 1);
    expect(ids).toEqual([1, 2, 3, 4]);
  });
});

describe('applyBannerOrder', () => {
  const banners = [
    createBanner({ id: 1, displayOrder: 1 }),
    createBanner({ id: 2, displayOrder: 2 }),
    createBanner({ id: 3, displayOrder: 3 }),
    createBanner({
      id: 4,
      displayOrder: 4,
      cancelledAt: '2026-12-01 00:00',
      updatedAt: '2026-12-01 00:00',
    }),
  ];

  test('전달한 순서대로 displayOrder를 1..N으로 매긴다', () => {
    const result = applyBannerOrder(banners, [3, 1, 2], NOW);
    const orderById = new Map(result.map((b) => [b.id, b.displayOrder]));

    expect(orderById.get(3)).toBe(1);
    expect(orderById.get(1)).toBe(2);
    expect(orderById.get(2)).toBe(3);
  });

  test('순서가 바뀐 배너만 updatedAt을 갱신한다', () => {
    const result = applyBannerOrder(banners, [1, 3, 2], NOW);
    const byId = new Map(result.map((b) => [b.id, b]));

    expect(byId.get(1)?.updatedAt).toBe('2025-12-01 00:00');
    expect(byId.get(2)?.updatedAt).toBe(NOW_TEXT);
    expect(byId.get(3)?.updatedAt).toBe(NOW_TEXT);
  });

  test('순서 목록에 없는 배너는 그대로 둔다', () => {
    const result = applyBannerOrder(banners, [3, 1, 2], NOW);

    expect(result.find((b) => b.id === 4)).toBe(banners[3]);
  });
});

describe('endBanner', () => {
  test.each([
    ['일반 기간', createBanner({ id: 1 })],
    ['무기한', createBanner({ id: 1, endAt: null, isIndefinite: true })],
  ])('진행중(%s) 배너를 클릭 시각에 종료한다', (_, banner) => {
    expect(getBannerStatus(banner, NOW)).toBe('active');

    const [ended] = endBanner([banner], 1, NOW);

    expect(ended.endAt).toBe(NOW_TEXT);
    expect(ended.isIndefinite).toBe(false);
    expect(ended.updatedAt).toBe(NOW_TEXT);
    expect(ended.cancelledAt).toBeNull();
    expect(getBannerStatus(ended, NOW)).toBe('ended');
  });

  test('다른 배너는 바꾸지 않는다', () => {
    const other = createBanner({ id: 2 });
    const result = endBanner([createBanner({ id: 1 }), other], 1, NOW);

    expect(result[1]).toBe(other);
  });
});

describe('cancelBanner', () => {
  test('예약 배너의 게시 기간은 유지하고 cancelledAt을 기록한다', () => {
    const reserved = createBanner({
      id: 1,
      startAt: '2028-03-01 00:00',
      endAt: '2028-03-31 23:59',
    });
    expect(getBannerStatus(reserved, NOW)).toBe('reserved');

    const [cancelled] = cancelBanner([reserved], 1, NOW);

    expect(cancelled.startAt).toBe(reserved.startAt);
    expect(cancelled.endAt).toBe(reserved.endAt);
    expect(cancelled.isIndefinite).toBe(reserved.isIndefinite);
    expect(cancelled.cancelledAt).toBe(NOW_TEXT);
    expect(cancelled.updatedAt).toBe(NOW_TEXT);
    expect(getBannerStatus(cancelled, NOW)).toBe('cancelled');
  });
});

describe('deleteBanner', () => {
  test('대상 배너만 제거한 새 배열을 반환한다', () => {
    const banners = [
      createBanner({ id: 1 }),
      createBanner({ id: 2 }),
      createBanner({ id: 3 }),
    ];

    const result = deleteBanner(banners, 2);

    expect(result.map(({ id }) => id)).toEqual([1, 3]);
    expect(banners).toHaveLength(3);
  });
});
