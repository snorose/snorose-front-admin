import { Label } from '@/shared/components/ui';

import { BANNER_FORM_TEXT } from '@/domains/Banners/constants';
import type {
  BannerDraftStatus,
  BannerEditorMode,
  BannerOrderOption,
} from '@/domains/Banners/types';

import { BannerOrderOptionCard } from './BannerOrderOptionCard';

interface BannerDisplayOrderFieldProps {
  mode: BannerEditorMode;
  draftStatus: BannerDraftStatus;
  options: BannerOrderOption[];
  selectedIndex: number;
  onSelect: (index: number) => void;
}

function OrderGuide({ children }: { children: string }) {
  return (
    <p className='bg-muted/50 text-muted-foreground rounded-md border px-3 py-3 text-sm'>
      {children}
    </p>
  );
}

function getGuideText(
  mode: BannerEditorMode,
  draftStatus: BannerDraftStatus,
  optionCount: number
) {
  if (draftStatus === 'reserved') return BANNER_FORM_TEXT.reservedOrderGuide;
  if (draftStatus === 'ended') {
    return mode === 'edit'
      ? BANNER_FORM_TEXT.endedEditOrderGuide
      : BANNER_FORM_TEXT.endedActiveOrderGuide;
  }
  if (optionCount === 0) return BANNER_FORM_TEXT.firstActiveOrderGuide;
  return null;
}

/** 노출 순서 선택. 진행중·미입력이면 위치 카드, 그 외에는 상태별 안내 문구를 보여줍니다. */
export function BannerDisplayOrderField({
  mode,
  draftStatus,
  options,
  selectedIndex,
  onSelect,
}: BannerDisplayOrderFieldProps) {
  const guideText = getGuideText(mode, draftStatus, options.length);

  return (
    <div className='flex flex-col gap-2'>
      <Label required>{BANNER_FORM_TEXT.displayOrderLabel}</Label>
      {guideText ? (
        <OrderGuide>{guideText}</OrderGuide>
      ) : (
        <div
          role='radiogroup'
          aria-label={BANNER_FORM_TEXT.displayOrderGroupLabel}
          className='flex flex-col gap-2'
        >
          {options.map((option) => (
            <BannerOrderOptionCard
              key={option.index}
              option={option}
              selected={option.index === selectedIndex}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}
