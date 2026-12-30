import { type Dispatch, type SetStateAction, useState } from 'react';

import { toast } from 'sonner';

import {
  BANNER_ACTION_META,
  BANNER_REORDER_TEXT,
} from '@/domains/Banners/constants';
import type {
  BannerActionTarget,
  BannerActionType,
  BannerItem,
} from '@/domains/Banners/types';
import {
  applyBannerOrder,
  cancelBanner,
  deleteBanner,
  endBanner,
} from '@/domains/Banners/utils';

type BannerActionHandler = (
  banners: BannerItem[],
  bannerId: number
) => BannerItem[];

const BANNER_ACTION_HANDLERS: Record<BannerActionType, BannerActionHandler> = {
  end: (banners, bannerId) => endBanner(banners, bannerId),
  cancel: (banners, bannerId) => cancelBanner(banners, bannerId),
  delete: (banners, bannerId) => deleteBanner(banners, bannerId),
};

/** 배너 순서 저장 및 종료·취소·삭제 확인 모달 동작을 관리하는 훅 */
export function useBannerActions(
  setBanners: Dispatch<SetStateAction<BannerItem[]>>
) {
  const [actionTarget, setActionTarget] = useState<BannerActionTarget | null>(
    null
  );

  const openActionModal = (type: BannerActionType) => (banner: BannerItem) => {
    setActionTarget({ type, banner });
  };

  const closeActionModal = () => {
    setActionTarget(null);
  };

  const confirmAction = ({ type, banner }: BannerActionTarget) => {
    const apply = BANNER_ACTION_HANDLERS[type];
    setBanners((prevBanners) => apply(prevBanners, banner.id));
    toast.success(BANNER_ACTION_META[type].successMessage);
    setActionTarget(null);
  };

  const saveOrder = (orderedIds: number[]) => {
    setBanners((prevBanners) => applyBannerOrder(prevBanners, orderedIds));
    toast.success(BANNER_REORDER_TEXT.savedToast);
  };

  return {
    actionTarget,
    openActionModal,
    closeActionModal,
    confirmAction,
    saveOrder,
  };
}
