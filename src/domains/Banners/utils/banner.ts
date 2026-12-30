import { formatDateTimeToMinutes } from '@/shared/utils';

import type { BannerItem, BannerStatus } from '../types';

const INDEFINITE_LABEL = '무기한';
const PERIOD_SEPARATOR = ' ~ ';
/** 'YYYY-MM-DD' 길이 */
const DATE_PREFIX_LENGTH = 10;
const INVALID_TIME_FALLBACK = 0;

export function parseBannerDateTime(value: string): Date {
  return new Date(value.replace(' ', 'T'));
}

function toTime(value: string): number {
  const time = parseBannerDateTime(value).getTime();
  return Number.isNaN(time) ? INVALID_TIME_FALLBACK : time;
}

function getDatePart(value: string | null): string {
  return value ? value.slice(0, DATE_PREFIX_LENGTH) : '';
}

/**
 * 배너 상태 판정
 *
 * 취소는 종료일시를 덮어쓰지 않고 cancelledAt으로 구분하므로 가장 먼저 확인한다.
 */
export function getBannerStatus(
  banner: BannerItem,
  now: Date = new Date()
): BannerStatus {
  if (banner.cancelledAt) return 'cancelled';

  const startDate = parseBannerDateTime(banner.startAt);
  if (now < startDate) return 'reserved';

  if (!banner.isIndefinite && banner.endAt) {
    const endDate = parseBannerDateTime(banner.endAt);
    // 종료 처리 시 클릭 시각을 endAt으로 기록하므로 같은 시각부터 종료로 본다.
    if (now >= endDate) return 'ended';
  }

  return 'active';
}

export function isActiveOrReservedStatus(status: BannerStatus): boolean {
  return status === 'active' || status === 'reserved';
}

export function partitionBanners(
  banners: BannerItem[],
  now: Date = new Date()
): { activeAndReserved: BannerItem[]; closed: BannerItem[] } {
  const activeAndReserved: BannerItem[] = [];
  const closed: BannerItem[] = [];

  banners.forEach((banner) => {
    if (isActiveOrReservedStatus(getBannerStatus(banner, now))) {
      activeAndReserved.push(banner);
    } else {
      closed.push(banner);
    }
  });

  activeAndReserved.sort((a, b) =>
    a.displayOrder !== b.displayOrder
      ? a.displayOrder - b.displayOrder
      : a.id - b.id
  );
  closed.sort((a, b) => toTime(b.updatedAt) - toTime(a.updatedAt));

  return { activeAndReserved, closed };
}

/**
 * 진행중 배너에만 1부터 순번을 부여한다. 예약 배너는 Map에 넣지 않는다.
 */
export function getActiveDisplayOrderMap(
  activeAndReserved: BannerItem[],
  now: Date = new Date()
): Map<number, number> {
  const orderMap = new Map<number, number>();

  activeAndReserved.forEach((banner) => {
    if (getBannerStatus(banner, now) === 'active') {
      orderMap.set(banner.id, orderMap.size + 1);
    }
  });

  return orderMap;
}

export function getBannerPeriodRange(
  banner: BannerItem
): { start: string; end: string } | null {
  const startDate = getDatePart(banner.startAt);
  if (!startDate) return null;

  const endDate =
    banner.isIndefinite || !banner.endAt
      ? INDEFINITE_LABEL
      : getDatePart(banner.endAt);

  return { start: startDate, end: endDate };
}

export function formatBannerPeriod(banner: BannerItem): string {
  const range = getBannerPeriodRange(banner);
  return range
    ? `${range.start}${PERIOD_SEPARATOR}${range.end}`
    : INDEFINITE_LABEL;
}

export function formatBannerDateTime(value: string): string {
  return formatDateTimeToMinutes(value);
}
