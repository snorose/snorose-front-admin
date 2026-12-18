import { useEffect, useRef } from 'react';

/**
 * 배너 이미지 첨부 훅.
 * 이 훅이 만든 blob URL만 추적해, 저장하지 않고 닫히거나 언마운트되면 revoke합니다.
 * (기존 배너 이미지 URL은 건드리지 않습니다.)
 */
export function useBannerImagePreview(
  open: boolean,
  onChange: (imageUrl: string, imageFileName: string) => void
) {
  const inputRef = useRef<HTMLInputElement>(null);
  const tempImageUrlRef = useRef<string | null>(null);

  const revokeTempImageUrl = () => {
    if (tempImageUrlRef.current) {
      URL.revokeObjectURL(tempImageUrlRef.current);
      tempImageUrlRef.current = null;
    }
  };

  useEffect(() => {
    if (!open) return;
    return () => revokeTempImageUrl();
  }, [open]);

  const selectImage = (file: File | undefined) => {
    if (!file) return;

    revokeTempImageUrl();
    const imageUrl = URL.createObjectURL(file);
    tempImageUrlRef.current = imageUrl;
    onChange(imageUrl, file.name);
  };

  const removeImage = () => {
    revokeTempImageUrl();
    onChange('', '');

    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  /** 저장된 이미지 URL은 배너 데이터가 소유하므로 더 이상 revoke 대상이 아니다. */
  const releaseOnSave = () => {
    tempImageUrlRef.current = null;
  };

  return { inputRef, selectImage, removeImage, releaseOnSave };
}
