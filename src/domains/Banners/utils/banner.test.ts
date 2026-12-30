import { describe, expect, test } from 'vitest';

import type { BannerItem } from '../types';
import {
  formatBannerPeriod,
  getActiveDisplayOrderMap,
  getBannerStatus,
  partitionBanners,
} from './banner';

const NOW = new Date('2026-12-18T12:00:00');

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

describe('getBannerStatus', () => {
  test('기간 안에 있으면 진행중이다', () => {
    expect(getBannerStatus(createBanner(), NOW)).toBe('active');
  });

  test('무기한 배너는 시작일 이후 진행중이다', () => {
    const banner = createBanner({ endAt: null, isIndefinite: true });
    expect(getBannerStatus(banner, NOW)).toBe('active');
  });

  test('시작일 전이면 예약이다', () => {
    const banner = createBanner({
      startAt: '2028-03-01T00:00',
      endAt: '2028-03-31T23:59',
    });
    expect(getBannerStatus(banner, NOW)).toBe('reserved');
  });

  test('종료일이 지나면 종료다', () => {
    const banner = createBanner({
      startAt: '2025-05-01 00:00',
      endAt: '2025-05-31 23:59',
    });
    expect(getBannerStatus(banner, NOW)).toBe('ended');
  });

  test('현재 시각이 종료일시와 같으면 종료다', () => {
    const banner = createBanner({ endAt: '2026-12-18 12:00' });
    expect(getBannerStatus(banner, new Date('2026-12-18T12:00:00'))).toBe(
      'ended'
    );
  });

  test('종료일시 1분 전이면 진행중이다', () => {
    const banner = createBanner({ endAt: '2026-12-18 12:01' });
    expect(getBannerStatus(banner, new Date('2026-12-18T12:00:00'))).toBe(
      'active'
    );
  });

  test('무기한 배너는 endAt이 과거여도 종료되지 않는다', () => {
    const banner = createBanner({
      endAt: '2025-01-01 00:00',
      isIndefinite: true,
    });
    expect(getBannerStatus(banner, NOW)).toBe('active');
  });

  test('미래 기간이어도 cancelledAt이 있으면 취소다', () => {
    const banner = createBanner({
      startAt: '2028-09-01 00:00',
      endAt: '2028-09-30 23:59',
      cancelledAt: '2026-12-01 15:20',
    });
    expect(getBannerStatus(banner, NOW)).toBe('cancelled');
  });
});

describe('partitionBanners', () => {
  test('진행중·예약은 노출 순서대로, 종료·취소는 최근 수정순으로 나눈다', () => {
    const activeLater = createBanner({ id: 1, displayOrder: 3 });
    const reserved = createBanner({
      id: 2,
      displayOrder: 1,
      startAt: '2028-01-01 00:00',
      endAt: '2028-12-31 23:59',
    });
    const activeTieHigherId = createBanner({ id: 4, displayOrder: 2 });
    const activeTieLowerId = createBanner({ id: 3, displayOrder: 2 });
    const endedOld = createBanner({
      id: 5,
      startAt: '2025-01-01 00:00',
      endAt: '2025-01-31 23:59',
      updatedAt: '2025-02-01 00:00',
    });
    const cancelledRecent = createBanner({
      id: 6,
      cancelledAt: '2026-12-01 00:00',
      updatedAt: '2026-12-01 00:00',
    });

    const { activeAndReserved, closed } = partitionBanners(
      [
        activeLater,
        endedOld,
        reserved,
        activeTieHigherId,
        cancelledRecent,
        activeTieLowerId,
      ],
      NOW
    );

    expect(activeAndReserved.map(({ id }) => id)).toEqual([2, 3, 4, 1]);
    expect(closed.map(({ id }) => id)).toEqual([6, 5]);
  });
});

describe('getActiveDisplayOrderMap', () => {
  test('사이에 예약 배너가 있어도 진행중 배너에만 연속 순번을 매긴다', () => {
    const active1 = createBanner({ id: 10, displayOrder: 1 });
    const reservedA = createBanner({
      id: 20,
      displayOrder: 2,
      startAt: '2028-01-01 00:00',
      endAt: '2028-12-31 23:59',
    });
    const active2 = createBanner({ id: 30, displayOrder: 3 });

    const orderMap = getActiveDisplayOrderMap(
      [active1, reservedA, active2],
      NOW
    );

    expect(orderMap.get(10)).toBe(1);
    expect(orderMap.get(30)).toBe(2);
    expect(orderMap.get(20)).toBeUndefined();
  });
});

describe('formatBannerPeriod', () => {
  test('일반 기간은 시작일 ~ 종료일로 표시한다', () => {
    expect(formatBannerPeriod(createBanner())).toBe('2026-01-01 ~ 2027-12-31');
  });

  test('무기한 배너는 시작일 ~ 무기한으로 표시한다', () => {
    const banner = createBanner({ endAt: null, isIndefinite: true });
    expect(formatBannerPeriod(banner)).toBe('2026-01-01 ~ 무기한');
  });
});
