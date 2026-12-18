import type { BannerItem } from '@/domains/Banners/types';

const BASE_IMAGE_URL = 'https://placehold.co/1200x400/png';
const BASE_LINK_URL = 'https://snorose.com';

interface MockBannerOptions extends Partial<BannerItem> {
  linkPath: string;
  period: [startAt: string, endAt: string | null];
  createdAt: string;
  /** 생략하면 linkPath의 마지막 경로를 쓴다. */
  imageKey?: string;
}

/** displayOrder는 id, updatedAt은 createdAt을 기본값으로 쓴다. */
function createMockBanner(
  id: number,
  title: string,
  { linkPath, period: [startAt, endAt], imageKey, ...rest }: MockBannerOptions
): BannerItem {
  const fileKey = imageKey ?? linkPath.split('/').at(-1);

  return {
    id,
    title,
    startAt,
    endAt,
    isIndefinite: false,
    linkUrl: `${BASE_LINK_URL}${linkPath}`,
    openInNewTab: false,
    imageUrl: `${BASE_IMAGE_URL}?text=Banner+${id}`,
    imageFileName: `banner-${fileKey}.png`,
    displayOrder: id,
    cancelledAt: null,
    updatedAt: rest.createdAt,
    ...rest,
  };
}

export const MOCK_BANNERS: BannerItem[] = [
  createMockBanner(1, '스노로즈 상시 안내 배너', {
    linkPath: '/notice',
    imageKey: 'always',
    period: ['2026-01-01 00:00', null],
    isIndefinite: true,
    createdAt: '2025-12-20 10:00',
  }),
  createMockBanner(2, '2028 신학기 이벤트 배너', {
    linkPath: '/event/2028-spring',
    period: ['2028-03-01 00:00', '2028-03-31 23:59'],
    openInNewTab: true,
    createdAt: '2026-11-01 09:00',
  }),
  createMockBanner(3, '2026~2027 커뮤니티 가이드 배너', {
    linkPath: '/guide',
    period: ['2026-01-01 00:00', '2027-12-31 23:59'],
    createdAt: '2025-12-15 14:00',
    updatedAt: '2026-02-01 11:30',
  }),
  createMockBanner(4, '2028 여름 시험기간 응원 배너', {
    linkPath: '/event/2028-exam',
    period: ['2028-06-01 00:00', '2028-06-30 23:59'],
    openInNewTab: true,
    createdAt: '2026-11-10 16:00',
  }),
  createMockBanner(5, '2025 축제 안내 배너', {
    linkPath: '/event/2025-festival',
    period: ['2025-05-01 00:00', '2025-05-31 23:59'],
    openInNewTab: true,
    createdAt: '2025-04-20 10:00',
    updatedAt: '2025-06-01 09:00',
  }),
  createMockBanner(6, '2025 겨울방학 안내 배너', {
    linkPath: '/notice/winter',
    imageKey: '2025-winter',
    period: ['2025-12-01 00:00', '2025-12-31 23:59'],
    createdAt: '2025-11-20 13:00',
    updatedAt: '2026-01-02 10:00',
  }),
  createMockBanner(7, '2028 가을 이벤트 배너 (취소)', {
    linkPath: '/event/2028-autumn',
    period: ['2028-09-01 00:00', '2028-09-30 23:59'],
    openInNewTab: true,
    cancelledAt: '2026-12-01 15:20',
    createdAt: '2026-11-15 10:00',
    updatedAt: '2026-12-01 15:20',
  }),
];
