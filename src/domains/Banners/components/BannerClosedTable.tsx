import { Pencil, RotateCcw, Trash2 } from 'lucide-react';

import { Button, Table } from '@/shared/components/ui';

import {
  BANNER_TABLE_TEXT,
  CLOSED_BANNER_COLUMNS,
} from '@/domains/Banners/constants';
import type { BannerItem } from '@/domains/Banners/types';
import { formatBannerDateTime, getBannerStatus } from '@/domains/Banners/utils';

import { BannerPeriodCell } from './BannerPeriodCell';
import { BannerStatusBadge } from './BannerStatusBadge';
import { BannerTableSection } from './BannerTableSection';

type BannerAction = (banner: BannerItem) => void;

interface BannerClosedTableProps {
  banners: BannerItem[];
  now?: Date;
  onEdit?: BannerAction;
  onRestore?: BannerAction;
  onDelete?: BannerAction;
}

const { actions } = BANNER_TABLE_TEXT;

/** 종료·취소 배너 목록. 취소 배너도 원래 예약된 게시 기간을 그대로 보여줍니다. */
export function BannerClosedTable({
  banners,
  now = new Date(),
  onEdit,
  onRestore,
  onDelete,
}: BannerClosedTableProps) {
  const rowActions = [
    { label: actions.edit, Icon: Pencil, onClick: onEdit },
    { label: actions.restore, Icon: RotateCcw, onClick: onRestore },
    {
      label: actions.delete,
      Icon: Trash2,
      onClick: onDelete,
      className: 'hover:bg-destructive/10 hover:text-destructive',
    },
  ];

  return (
    <BannerTableSection
      ariaLabel={BANNER_TABLE_TEXT.closedSectionAriaLabel}
      title={BANNER_TABLE_TEXT.closedSectionTitle}
      count={banners.length}
      columns={CLOSED_BANNER_COLUMNS}
      isEmpty={banners.length === 0}
      emptyMessage={BANNER_TABLE_TEXT.closedEmptyMessage}
    >
      {banners.map((banner) => (
        <Table.Row key={banner.id}>
          <Table.Cell className='text-center'>
            <BannerStatusBadge status={getBannerStatus(banner, now)} />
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
          <Table.Cell>
            <div className='flex justify-center gap-1'>
              {rowActions.map(({ label, Icon, onClick, className }) => (
                <Button
                  key={label}
                  type='button'
                  variant='ghost'
                  size='icon-sm'
                  className={className}
                  aria-label={label}
                  onClick={() => onClick?.(banner)}
                >
                  <Icon aria-hidden='true' />
                </Button>
              ))}
            </div>
          </Table.Cell>
        </Table.Row>
      ))}
    </BannerTableSection>
  );
}
