import { type Dispatch, type SetStateAction, useState } from 'react';

import { toast } from 'sonner';

import { BANNER_EDITOR_COPY } from '@/domains/Banners/constants';
import type {
  BannerEditorMode,
  BannerEditorState,
  BannerFormValues,
  BannerItem,
} from '@/domains/Banners/types';
import { saveBannerFromForm } from '@/domains/Banners/utils';

/** 등록·수정·복구 모달의 열림 상태와 저장 반영을 관리하는 훅 */
export function useBannerEditor(
  setBanners: Dispatch<SetStateAction<BannerItem[]>>
) {
  const [editorState, setEditorState] = useState<BannerEditorState | null>(
    null
  );

  const openEditor =
    (mode: BannerEditorMode) =>
    (banner: BannerItem | null = null) =>
      setEditorState({ mode, banner });

  const closeEditor = () => setEditorState(null);

  const submitEditor = (values: BannerFormValues) => {
    if (!editorState) return;

    const { mode, banner } = editorState;
    setBanners((prevBanners) =>
      saveBannerFromForm(prevBanners, values, mode, banner?.id ?? null)
    );
    toast.success(BANNER_EDITOR_COPY[mode].successMessage);
    closeEditor();
  };

  return { editorState, openEditor, closeEditor, submitEditor };
}
