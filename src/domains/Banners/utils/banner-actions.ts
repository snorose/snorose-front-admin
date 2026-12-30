import type { BannerItem } from '../types';

const DATE_SEPARATOR = '-';
const TIME_SEPARATOR = ':';
const DATE_TIME_SEPARATOR = ' ';
const TWO_DIGIT_LENGTH = 2;
/** Date#getMonth()는 0부터 시작한다. */
const MONTH_INDEX_OFFSET = 1;
const FIRST_DISPLAY_ORDER = 1;

function padTwoDigits(value: number): string {
  return String(value).padStart(TWO_DIGIT_LENGTH, '0');
}

/** 로컬 시간 기준 'YYYY-MM-DD HH:mm' 문자열 */
export function formatNowDateTime(now: Date = new Date()): string {
  const date = [
    now.getFullYear(),
    padTwoDigits(now.getMonth() + MONTH_INDEX_OFFSET),
    padTwoDigits(now.getDate()),
  ].join(DATE_SEPARATOR);
  const time = [
    padTwoDigits(now.getHours()),
    padTwoDigits(now.getMinutes()),
  ].join(TIME_SEPARATOR);

  return `${date}${DATE_TIME_SEPARATOR}${time}`;
}

/** fromId를 toId 위치로 옮긴 새 배열. 이동할 수 없으면 복사본을 반환한다. */
export function reorderActiveBanners(
  activeIds: number[],
  fromId: number,
  toId: number
): number[] {
  const fromIndex = activeIds.indexOf(fromId);
  const toIndex = activeIds.indexOf(toId);

  if (fromId === toId || fromIndex === -1 || toIndex === -1) {
    return [...activeIds];
  }

  const reordered = [...activeIds];
  reordered.splice(fromIndex, 1);
  reordered.splice(toIndex, 0, fromId);

  return reordered;
}

/**
 * orderedActiveIds 순서대로 displayOrder를 1..N으로 매기고,
 * 순서가 실제로 바뀐 배너만 updatedAt을 갱신한다.
 */
export function applyBannerOrder(
  banners: BannerItem[],
  orderedActiveIds: number[],
  now: Date = new Date()
): BannerItem[] {
  const nextOrderMap = new Map(
    orderedActiveIds.map((id, index) => [id, index + FIRST_DISPLAY_ORDER])
  );
  const updatedAt = formatNowDateTime(now);

  return banners.map((banner) => {
    const nextOrder = nextOrderMap.get(banner.id);

    if (nextOrder === undefined || nextOrder === banner.displayOrder) {
      return banner;
    }

    return { ...banner, displayOrder: nextOrder, updatedAt };
  });
}

function updateBanner(
  banners: BannerItem[],
  bannerId: number,
  update: (banner: BannerItem) => BannerItem
): BannerItem[] {
  return banners.map((banner) =>
    banner.id === bannerId ? update(banner) : banner
  );
}

/** 진행중 배너 종료: 클릭 시각을 endAt으로 기록해 '종료' 상태로 만든다. */
export function endBanner(
  banners: BannerItem[],
  bannerId: number,
  now: Date = new Date()
): BannerItem[] {
  const clickedAt = formatNowDateTime(now);

  return updateBanner(banners, bannerId, (banner) => ({
    ...banner,
    endAt: clickedAt,
    isIndefinite: false,
    updatedAt: clickedAt,
  }));
}

/** 예약 배너 취소: 게시 기간은 유지하고 클릭 시각을 cancelledAt으로 기록한다. */
export function cancelBanner(
  banners: BannerItem[],
  bannerId: number,
  now: Date = new Date()
): BannerItem[] {
  const clickedAt = formatNowDateTime(now);

  return updateBanner(banners, bannerId, (banner) => ({
    ...banner,
    cancelledAt: clickedAt,
    updatedAt: clickedAt,
  }));
}

export function deleteBanner(
  banners: BannerItem[],
  bannerId: number
): BannerItem[] {
  return banners.filter((banner) => banner.id !== bannerId);
}
