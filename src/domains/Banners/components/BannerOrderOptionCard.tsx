import { ChevronRight } from 'lucide-react';

import { cn } from '@/shared/lib';

import type { BannerOrderOption } from '@/domains/Banners/types';

interface BannerOrderOptionCardProps {
  option: BannerOrderOption;
  selected: boolean;
  onSelect: (index: number) => void;
}

/** 노출 순서 radiogroup의 위치 선택 카드 한 개 */
export function BannerOrderOptionCard({
  option,
  selected,
  onSelect,
}: BannerOrderOptionCardProps) {
  return (
    <button
      type='button'
      role='radio'
      aria-checked={selected}
      onClick={() => onSelect(option.index)}
      className={cn(
        'flex w-full items-center gap-3 rounded-md border px-3 py-2.5 text-left transition-colors',
        selected
          ? 'border-primary bg-primary/5 hover:bg-primary/5'
          : 'border-border bg-background hover:bg-muted/50'
      )}
    >
      <span
        className={cn(
          'inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
          selected
            ? 'bg-primary text-primary-foreground'
            : 'bg-muted text-muted-foreground'
        )}
      >
        {option.orderNumber}
      </span>
      <span className='flex min-w-0 flex-1 flex-col'>
        <span className={cn('text-sm font-medium', selected && 'text-primary')}>
          {option.label}
        </span>
        <span className='text-muted-foreground truncate text-xs'>
          {option.description}
        </span>
      </span>
      {selected && (
        <ChevronRight
          className='text-primary size-4 shrink-0'
          aria-hidden='true'
        />
      )}
    </button>
  );
}
