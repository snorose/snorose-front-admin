import type { ComponentProps } from 'react';

import { GripVertical } from 'lucide-react';

import { Button } from '@/shared/components/ui';

import { BANNER_TABLE_TEXT } from '@/domains/Banners/constants';

interface BannerDragHandleProps extends ComponentProps<typeof Button> {
  bannerTitle: string;
}

/** 행 드래그를 시작할 수 있는 유일한 손잡이. 드래그 이벤트는 useBannerReorder의 핸들 props로 연결합니다. */
export function BannerDragHandle({
  bannerTitle,
  ...handleProps
}: BannerDragHandleProps) {
  return (
    <Button
      type='button'
      variant='ghost'
      size='icon-sm'
      className='text-muted-foreground cursor-grab active:cursor-grabbing'
      aria-label={`${bannerTitle} ${BANNER_TABLE_TEXT.dragHandleLabel}`}
      {...handleProps}
    >
      <GripVertical aria-hidden='true' />
    </Button>
  );
}
