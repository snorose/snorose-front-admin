import type { RefObject } from 'react';

import { ImageIcon, Upload, X } from 'lucide-react';

import { Button, Label } from '@/shared/components/ui';

import { BANNER_FORM_TEXT } from '@/domains/Banners/constants';

import { BannerImagePreview } from './BannerImagePreview';

interface BannerImageFieldProps {
  title: string;
  imageUrl: string;
  imageFileName: string;
  inputRef: RefObject<HTMLInputElement | null>;
  onSelectImage: (file: File | undefined) => void;
  onRemoveImage: () => void;
}

/** 이미지 업로드 영역과 미리보기 박스 */
export function BannerImageField({
  title,
  imageUrl,
  imageFileName,
  inputRef,
  onSelectImage,
  onRemoveImage,
}: BannerImageFieldProps) {
  const hasImage = Boolean(imageUrl || imageFileName);

  return (
    <div className='grid gap-4 md:grid-cols-2'>
      <div className='flex min-w-0 flex-col gap-2'>
        <Label htmlFor='banner-image-file'>
          {BANNER_FORM_TEXT.imageUploadLabel}
        </Label>
        <input
          ref={inputRef}
          id='banner-image-file'
          type='file'
          accept='image/*'
          className='sr-only'
          tabIndex={-1}
          aria-hidden='true'
          onChange={(event) => onSelectImage(event.target.files?.[0])}
        />
        <button
          type='button'
          onClick={() => inputRef.current?.click()}
          className='border-border text-muted-foreground hover:bg-muted/50 flex h-36 w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-sm transition-colors'
        >
          <Upload className='size-5' aria-hidden='true' />
          {BANNER_FORM_TEXT.imageUploadPrompt}
        </button>
        {hasImage && (
          <div className='flex min-w-0 items-center gap-2 rounded-md border px-3 py-2 text-sm'>
            <ImageIcon
              className='text-muted-foreground size-4 shrink-0'
              aria-hidden='true'
            />
            <span className='min-w-0 flex-1 truncate'>
              {imageFileName || BANNER_FORM_TEXT.existingImageFallback}
            </span>
            <Button
              type='button'
              variant='ghost'
              size='icon-sm'
              aria-label={BANNER_FORM_TEXT.imageRemoveLabel}
              onClick={onRemoveImage}
            >
              <X aria-hidden='true' />
            </Button>
          </div>
        )}
      </div>

      <BannerImagePreview title={title} imageUrl={imageUrl} />
    </div>
  );
}
