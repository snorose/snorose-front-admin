import { cn } from '@/shared/lib';

import { BANNER_TABLE_TEXT } from '@/domains/Banners/constants';

interface BannerDisplayOrderBadgeProps {
  /** 진행중 배너의 노출 순번. 예약 배너는 undefined */
  order: number | undefined;
}

export function BannerDisplayOrderBadge({
  order,
}: BannerDisplayOrderBadgeProps) {
  if (order === undefined) {
    return (
      <span className='text-muted-foreground'>
        {BANNER_TABLE_TEXT.noOrderSymbol}
      </span>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold',
        order === 1
          ? 'bg-primary text-primary-foreground'
          : 'bg-muted text-foreground'
      )}
    >
      {order}
    </span>
  );
}
