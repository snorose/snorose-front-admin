import { toDateTimeInputValue as toSharedDateTimeInputValue } from '@/shared/utils';

import {
  BANNER_EMPTY_FORM_VALUES,
  BANNER_ORDER_OPTION_TEXT,
} from '../constants';
import type {
  BannerEditorMode,
  BannerFormValues,
  BannerItem,
  BannerOrderOption,
} from '../types';
import { getBannerStatus } from './banner';

// banner-form.test.ts 등 기존 import 경로 호환
export { saveBannerFromForm } from './banner-save';
export { getDraftBannerStatus, validateBannerForm } from './banner-validation';

function getActiveBanners(
  banners: BannerItem[],
  now: Date,
  excludeBannerId?: number
): BannerItem[] {
  return banners.filter(
    (banner) =>
      banner.id !== excludeBannerId && getBannerStatus(banner, now) === 'active'
  );
}

/** 'YYYY-MM-DD HH:mm' | 'YYYY-MM-DDTHH:mm' → 'YYYY-MM-DDTHH:mm' */
export function toDateTimeInputValue(value: string | null): string {
  return toSharedDateTimeInputValue(value);
}

export function createBannerFormValues(
  mode: BannerEditorMode,
  banner: BannerItem | null,
  activeAndReserved: BannerItem[],
  now: Date = new Date()
): BannerFormValues {
  const others = getActiveBanners(activeAndReserved, now, banner?.id);
  const lastPosition = others.length;

  if (mode === 'create' || !banner) {
    return { ...BANNER_EMPTY_FORM_VALUES, activePositionIndex: lastPosition };
  }

  const ownPosition =
    mode === 'edit' && getBannerStatus(banner, now) === 'active'
      ? getActiveBanners(activeAndReserved, now).findIndex(
          ({ id }) => id === banner.id
        )
      : -1;

  return {
    title: banner.title,
    startAt: toDateTimeInputValue(banner.startAt),
    endAt: toDateTimeInputValue(banner.endAt),
    isIndefinite: banner.isIndefinite,
    activePositionIndex: ownPosition === -1 ? lastPosition : ownPosition,
    linkUrl: banner.linkUrl,
    openInNewTab: banner.openInNewTab,
    imageUrl: banner.imageUrl,
    imageFileName: banner.imageFileName,
  };
}

export function getBannerOrderOptions(
  activeAndReserved: BannerItem[],
  excludeBannerId?: number,
  now: Date = new Date()
): BannerOrderOption[] {
  const actives = getActiveBanners(activeAndReserved, now, excludeBannerId);
  if (actives.length === 0) return [];

  const { firstLabel, nthSuffix, lastSuffix, beforeSuffix, afterSuffix } =
    BANNER_ORDER_OPTION_TEXT;

  return Array.from({ length: actives.length + 1 }, (_, index) => {
    const orderNumber = index + 1;
    const isLast = index === actives.length;
    // 맨 앞은 첫 진행중 배너 '앞', 나머지는 직전 진행중 배너 '뒤' 기준이다.
    const [anchor, suffix] =
      index === 0
        ? [actives[0], beforeSuffix]
        : [actives[index - 1], afterSuffix];

    return {
      index,
      orderNumber,
      label:
        index === 0
          ? firstLabel
          : `${orderNumber}${nthSuffix}${isLast ? lastSuffix : ''}`,
      description: `"${anchor.title}" ${suffix}`,
    };
  });
}
