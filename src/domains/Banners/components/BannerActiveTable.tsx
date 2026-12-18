import { GripVertical } from 'lucide-react';

import { Button, Table } from '@/shared/components/ui';

import {
  ACTIVE_BANNER_COLUMNS,
  BANNER_TABLE_TEXT,
} from '@/domains/Banners/constants';
import type { BannerItem } from '@/domains/Banners/types';
import {
  formatBannerDateTime,
  getActiveDisplayOrderMap,
  getBannerStatus,
} from '@/domains/Banners/utils';

import { BannerActiveRowMenu } from './BannerActiveRowMenu';
import { BannerDisplayOrderBadge } from './BannerDisplayOrderBadge';
import { BannerPeriodCell } from './BannerPeriodCell';
import { BannerStatusBadge } from './BannerStatusBadge';
import { BannerTableSection } from './BannerTableSection';

type BannerAction = (banner: BannerItem) => void;

interface BannerActiveTableProps {
  banners: BannerItem[];
  now?: Date;
  onEdit?: BannerAction;
  onEnd?: BannerAction;
  onCancel?: BannerAction;
}

/** 진행중·예약 배너 목록. 노출 순서는 진행중 배너에만 연속 순번으로 표시합니다. */
export function BannerActiveTable({
  banners,
  now = new Date(),
  onEdit,
  onEnd,
  onCancel,
}: BannerActiveTableProps) {
  const displayOrderMap = getActiveDisplayOrderMap(banners, now);

  return (
    <BannerTableSection
      ariaLabel={BANNER_TABLE_TEXT.activeSectionAriaLabel}
      title={BANNER_TABLE_TEXT.activeSectionTitle}
      count={banners.length}
      headerRight={
        <p className='text-muted-foreground text-xs'>
          {BANNER_TABLE_TEXT.dragHint}
        </p>
      }
      columns={ACTIVE_BANNER_COLUMNS}
      isEmpty={banners.length === 0}
      emptyMessage={BANNER_TABLE_TEXT.activeEmptyMessage}
    >
      {banners.map((banner) => {
        const status = getBannerStatus(banner, now);

        return (
          <Table.Row key={banner.id}>
            <Table.Cell>
              {/* TODO: 2단계에서 드래그 이벤트 연결 */}
              <Button
                type='button'
                variant='ghost'
                size='icon-sm'
                className='text-muted-foreground cursor-grab'
                aria-label={BANNER_TABLE_TEXT.dragHandleLabel}
              >
                <GripVertical aria-hidden='true' />
              </Button>
            </Table.Cell>
            <Table.Cell className='text-center'>
              <BannerDisplayOrderBadge order={displayOrderMap.get(banner.id)} />
            </Table.Cell>
            <Table.Cell className='text-center'>
              <BannerStatusBadge status={status} />
            </Table.Cell>
            <Table.Cell className='max-w-[280px]'>
              <div className='truncate font-medium' title={banner.title}>
                {banner.title}
              </div>
            </Table.Cell>
            <BannerPeriodCell banner={banner} />
            <Table.Cell variant='date-time'>
              {formatBannerDateTime(banner.createdAt)}
            </Table.Cell>
            <Table.Cell variant='date-time'>
              {formatBannerDateTime(banner.updatedAt)}
            </Table.Cell>
            <Table.Cell className='text-center'>
              <BannerActiveRowMenu
                banner={banner}
                status={status}
                onEdit={onEdit}
                onEnd={onEnd}
                onCancel={onCancel}
              />
            </Table.Cell>
          </Table.Row>
        );
      })}
    </BannerTableSection>
  );
}
