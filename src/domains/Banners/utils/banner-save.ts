import type { BannerEditorMode, BannerFormValues, BannerItem } from '../types';
import {
  getBannerStatus,
  isActiveOrReservedStatus,
  parseBannerDateTime,
  partitionBanners,
} from './banner';
import { applyBannerOrder, formatNowDateTime } from './banner-actions';

function toStoredDateTime(value: string): string {
  return value.replace('T', ' ');
}

function getNextValue(values: number[]): number {
  return Math.max(0, ...values) + 1;
}

/** 진행중 배너 사이 activePositionIndex 위치의 activeAndReserved 삽입 인덱스 */
export function getActiveInsertIndex(
  activeAndReserved: BannerItem[],
  activePositionIndex: number,
  now: Date = new Date()
): number {
  const actives = activeAndReserved.filter(
    (banner) => getBannerStatus(banner, now) === 'active'
  );

  if (activePositionIndex <= 0) return 0;
  if (activePositionIndex >= actives.length) return activeAndReserved.length;

  return activeAndReserved.indexOf(actives[activePositionIndex - 1]) + 1;
}

/** 무기한은 저장 즉시 진행중이 되도록 시작일시를 현재 이전으로 맞춘다. */
function getSavedPeriod(
  values: BannerFormValues,
  existing: BannerItem | undefined,
  now: Date
): Pick<BannerItem, 'startAt' | 'endAt'> {
  if (!values.isIndefinite) {
    return {
      startAt: toStoredDateTime(values.startAt),
      endAt: toStoredDateTime(values.endAt),
    };
  }

  const keepsStart = existing && now >= parseBannerDateTime(existing.startAt);
  const startAt = keepsStart ? existing.startAt : formatNowDateTime(now);
  return { startAt: toStoredDateTime(startAt), endAt: null };
}

export function saveBannerFromForm(
  banners: BannerItem[],
  values: BannerFormValues,
  mode: BannerEditorMode,
  targetBannerId: number | null,
  now: Date = new Date()
): BannerItem[] {
  const nowStr = formatNowDateTime(now);
  const existing =
    mode === 'create'
      ? undefined
      : banners.find((b) => b.id === targetBannerId);
  // 수정·복구 대상이 없으면 아무것도 바꾸지 않는다.
  if (mode !== 'create' && !existing) return [...banners];
  const id = existing?.id ?? getNextValue(banners.map((b) => b.id));
  const savedBanner: BannerItem = {
    id,
    title: values.title.trim(),
    ...getSavedPeriod(values, existing, now),
    isIndefinite: values.isIndefinite,
    linkUrl: values.linkUrl.trim(),
    openInNewTab: values.openInNewTab,
    imageUrl: values.imageUrl,
    imageFileName: values.imageFileName,
    displayOrder:
      existing?.displayOrder ??
      getNextValue(banners.map((b) => b.displayOrder)),
    cancelledAt: mode === 'edit' ? (existing?.cancelledAt ?? null) : null,
    createdAt: existing?.createdAt ?? nowStr,
    updatedAt: nowStr,
  };

  const nextBanners = existing
    ? banners.map((banner) => (banner.id === id ? savedBanner : banner))
    : [...banners, savedBanner];
  const others = banners.filter((banner) => banner.id !== id);
  const { activeAndReserved } = partitionBanners(others, now);
  const orderedIds = activeAndReserved.map((banner) => banner.id);
  const nextStatus = getBannerStatus(savedBanner, now);

  if (nextStatus === 'active') {
    const position = values.activePositionIndex;
    const at = getActiveInsertIndex(activeAndReserved, position, now);
    orderedIds.splice(at, 0, id);
    return applyBannerOrder(nextBanners, orderedIds, now);
  }

  if (nextStatus === 'reserved') {
    const wasOpen =
      existing && isActiveOrReservedStatus(getBannerStatus(existing, now));
    if (mode === 'edit' && wasOpen) return nextBanners;
    return applyBannerOrder(nextBanners, [...orderedIds, id], now);
  }

  // 종료·취소 그룹은 기존 displayOrder를 유지한다.
  return nextBanners;
}
