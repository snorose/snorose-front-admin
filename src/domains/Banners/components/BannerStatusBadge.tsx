import { StatusBadge } from '@/shared/components';

import { BANNER_STATUS_META } from '@/domains/Banners/constants';
import type { BannerStatus } from '@/domains/Banners/types';

interface BannerStatusBadgeProps {
  status: BannerStatus;
}

export function BannerStatusBadge({ status }: BannerStatusBadgeProps) {
  const { label, tone } = BANNER_STATUS_META[status];

  return <StatusBadge tone={tone}>{label}</StatusBadge>;
}
