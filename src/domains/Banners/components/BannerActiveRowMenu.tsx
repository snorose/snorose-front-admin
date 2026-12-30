import { CircleStop, MoreHorizontal, Pencil, X } from 'lucide-react';

import { Button, DropdownMenu } from '@/shared/components/ui';

import { BANNER_TABLE_TEXT } from '@/domains/Banners/constants';
import type { BannerItem, BannerStatus } from '@/domains/Banners/types';

type BannerAction = (banner: BannerItem) => void;

export interface BannerActiveRowMenuActions {
  onEdit?: BannerAction;
  onEnd?: BannerAction;
  onCancel?: BannerAction;
}

interface BannerActiveRowMenuProps extends BannerActiveRowMenuActions {
  banner: BannerItem;
  status: BannerStatus;
}

const { actions } = BANNER_TABLE_TEXT;

/** 진행중이면 수정·종료, 예약이면 수정·취소를 보여주는 행 더보기 메뉴 */
export function BannerActiveRowMenu({
  banner,
  status,
  onEdit,
  onEnd,
  onCancel,
}: BannerActiveRowMenuProps) {
  const isActive = status === 'active';
  const StopIcon = isActive ? CircleStop : X;

  return (
    <DropdownMenu>
      <DropdownMenu.Trigger asChild>
        <Button
          type='button'
          variant='ghost'
          size='icon-sm'
          aria-label={`${banner.title} ${BANNER_TABLE_TEXT.rowMenuLabel}`}
        >
          <MoreHorizontal aria-hidden='true' />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align='end'>
        <DropdownMenu.Item onClick={() => onEdit?.(banner)}>
          <Pencil aria-hidden='true' />
          {actions.edit}
        </DropdownMenu.Item>
        <DropdownMenu.Item
          variant='destructive'
          onClick={() => (isActive ? onEnd : onCancel)?.(banner)}
        >
          <StopIcon aria-hidden='true' />
          {isActive ? actions.end : actions.cancel}
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu>
  );
}
