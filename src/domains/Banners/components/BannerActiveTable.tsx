import { Table } from '@/shared/components/ui';
import { cn } from '@/shared/lib';

import {
  ACTIVE_BANNER_COLUMNS,
  BANNER_TABLE_TEXT,
} from '@/domains/Banners/constants';
import { useBannerReorder } from '@/domains/Banners/hooks';
import type { BannerItem } from '@/domains/Banners/types';
import {
  formatBannerDateTime,
  getActiveDisplayOrderMap,
  getBannerStatus,
} from '@/domains/Banners/utils';

import {
  BannerActiveRowMenu,
  type BannerActiveRowMenuActions,
} from './BannerActiveRowMenu';
import { BannerDisplayOrderBadge } from './BannerDisplayOrderBadge';
import { BannerDragHandle } from './BannerDragHandle';
import { BannerOrderConfirmBar } from './BannerOrderConfirmBar';
import { BannerPeriodCell } from './BannerPeriodCell';
import { BannerStatusBadge } from './BannerStatusBadge';
import { BannerTableSection } from './BannerTableSection';

interface BannerActiveTableProps extends BannerActiveRowMenuActions {
  banners: BannerItem[];
  now?: Date;
  onSaveOrder?: (orderedActiveIds: number[]) => void;
}

/** 진행중·예약 배너 목록. 그립 핸들로 순서를 바꾸고, 노출 순서는 진행중 배너에만 매깁니다. */
export function BannerActiveTable({
  banners,
  now = new Date(),
  onSaveOrder,
  ...rowMenuActions
}: BannerActiveTableProps) {
  const reorder = useBannerReorder(banners, onSaveOrder);
  const { orderedBanners, draggingId, dragOverId } = reorder;
  const displayOrderMap = getActiveDisplayOrderMap(orderedBanners, now);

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
      topBanner={
        reorder.hasPendingOrderChange && (
          <BannerOrderConfirmBar
            onCancel={reorder.cancelOrder}
            onConfirm={reorder.confirmOrder}
          />
        )
      }
      columns={ACTIVE_BANNER_COLUMNS}
      isEmpty={orderedBanners.length === 0}
      emptyMessage={BANNER_TABLE_TEXT.activeEmptyMessage}
    >
      {orderedBanners.map((banner) => {
        const status = getBannerStatus(banner, now);

        return (
          <Table.Row
            key={banner.id}
            {...reorder.getRowDragProps(banner.id)}
            className={cn(
              draggingId === banner.id && 'opacity-50',
              dragOverId === banner.id &&
                draggingId !== banner.id &&
                'bg-muted/50 border-t-primary border-t-2'
            )}
          >
            <Table.Cell>
              <BannerDragHandle
                bannerTitle={banner.title}
                {...reorder.getHandleProps(banner.id)}
              />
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
                {...rowMenuActions}
              />
            </Table.Cell>
          </Table.Row>
        );
      })}
    </BannerTableSection>
  );
}
