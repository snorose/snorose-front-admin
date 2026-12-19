import { useState } from 'react';

import { toast } from 'sonner';

import { useDateTimeField } from '@/shared/hooks';

import type {
  BannerEditorMode,
  BannerFormValues,
  BannerItem,
} from '@/domains/Banners/types';
import {
  createBannerFormValues,
  getBannerOrderOptions,
  getDraftBannerStatus,
  validateBannerForm,
} from '@/domains/Banners/utils';

import { useBannerImagePreview } from './useBannerImagePreview';

interface UseBannerEditorFormParams {
  open: boolean;
  mode: BannerEditorMode;
  banner: BannerItem | null;
  activeAndReserved: BannerItem[];
  now: Date;
  onSubmit: (values: BannerFormValues) => void;
}

/** 배너 편집 폼 상태·날짜 필드 동기화·검증·이미지 첨부를 묶은 훅 */
export function useBannerEditorForm({
  open,
  mode,
  banner,
  activeAndReserved,
  now,
  onSubmit,
}: UseBannerEditorFormParams) {
  const buildValues = () =>
    createBannerFormValues(mode, banner, activeAndReserved, now);
  const [values, setValues] = useState<BannerFormValues>(buildValues);

  const updateValue = <K extends keyof BannerFormValues>(
    field: K,
    value: BannerFormValues[K]
  ) => setValues((prevValues) => ({ ...prevValues, [field]: value }));

  const startField = useDateTimeField({
    initialDateTime: values.startAt,
    onDateTimeChange: (dateTime) => updateValue('startAt', dateTime),
  });
  const endField = useDateTimeField({
    initialDateTime: values.endAt,
    onDateTimeChange: (dateTime) => updateValue('endAt', dateTime),
  });

  // 모달이 열리거나 대상이 바뀌면 렌더 중에 입력값과 날짜 필드를 다시 채운다.
  const resetKey = open ? `${mode}:${banner?.id ?? 'new'}` : null;
  const [prevResetKey, setPrevResetKey] = useState(resetKey);
  if (resetKey !== prevResetKey) {
    setPrevResetKey(resetKey);

    if (resetKey !== null) {
      const nextValues = buildValues();
      setValues(nextValues);
      startField.setDateTime(nextValues.startAt);
      endField.setDateTime(nextValues.endAt);
    }
  }

  const image = useBannerImagePreview(open, (imageUrl, imageFileName) =>
    setValues((prevValues) => ({ ...prevValues, imageUrl, imageFileName }))
  );

  const handleSave = () => {
    const errorMessage = validateBannerForm(values, mode, now);

    if (errorMessage) {
      toast.error(errorMessage);
      return;
    }

    image.releaseOnSave();
    onSubmit(values);
  };

  return {
    values,
    updateValue,
    startField,
    endField,
    draftStatus: getDraftBannerStatus(values, now),
    orderOptions: getBannerOrderOptions(activeAndReserved, banner?.id, now),
    imageField: {
      inputRef: image.inputRef,
      onSelectImage: image.selectImage,
      onRemoveImage: image.removeImage,
    },
    handleSave,
  };
}
