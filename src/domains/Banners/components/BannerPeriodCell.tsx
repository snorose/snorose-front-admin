import { PeriodRange } from '@/shared/components';
import { Table } from '@/shared/components/ui';

import type { BannerItem } from '@/domains/Banners/types';
import {
  formatBannerPeriod,
  getBannerPeriodRange,
} from '@/domains/Banners/utils';

interface BannerPeriodCellProps {
  banner: BannerItem;
}

/** 배너 게시 기간 셀. 공통 PeriodRange로 시작~종료를 한 열에 표시합니다. */
export function BannerPeriodCell({ banner }: BannerPeriodCellProps) {
  const range = getBannerPeriodRange(banner);

  return (
    <Table.Cell className='text-center font-medium tabular-nums'>
      {range ? (
        <PeriodRange start={range.start} end={range.end} />
      ) : (
        formatBannerPeriod(banner)
      )}
    </Table.Cell>
  );
}
