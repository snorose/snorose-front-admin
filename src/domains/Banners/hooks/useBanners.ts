import { useState } from 'react';

import type { BannerItem } from '@/domains/Banners/types';
import { partitionBanners } from '@/domains/Banners/utils';

import { MOCK_BANNERS } from '@/__mocks__';

/**
 * 배너 목록 상태 훅.
 * API 연동 전까지 `__mocks__` 데이터를 초기값으로 사용하며, 연동 시 이 훅 내부만 서버 상태로 교체합니다.
 */
export function useBanners(initialBanners: BannerItem[] = MOCK_BANNERS) {
  const [banners, setBanners] = useState<BannerItem[]>(initialBanners);
  const now = new Date();
  const { activeAndReserved, closed } = partitionBanners(banners, now);

  return {
    banners,
    setBanners,
    activeAndReserved,
    closed,
    now,
  };
}
