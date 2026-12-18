import { Label } from '@/shared/components/ui';

import { BANNER_FORM_TEXT } from '@/domains/Banners/constants';

interface BannerImagePreviewProps {
  title: string;
  imageUrl: string;
}

/** 첨부 이미지 미리보기 박스. 업로드 영역과 같은 높이(h-36)를 씁니다. */
export function BannerImagePreview({
  title,
  imageUrl,
}: BannerImagePreviewProps) {
  return (
    <div className='flex min-w-0 flex-col gap-2'>
      <Label>{BANNER_FORM_TEXT.imagePreviewLabel}</Label>
      <div className='bg-muted/50 text-muted-foreground flex h-36 w-full items-center justify-center overflow-hidden rounded-lg border text-sm'>
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={title || BANNER_FORM_TEXT.imagePreviewAltFallback}
            className='size-full object-cover'
          />
        ) : (
          BANNER_FORM_TEXT.imagePreviewPlaceholder
        )}
      </div>
    </div>
  );
}
