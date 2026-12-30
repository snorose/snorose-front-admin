export type BannerStatus = 'active' | 'reserved' | 'ended' | 'cancelled';

export type BannerActionType = 'end' | 'cancel' | 'delete';

export interface BannerItem {
  id: number;
  title: string;
  startAt: string;
  endAt: string | null;
  isIndefinite: boolean;
  linkUrl: string;
  openInNewTab: boolean;
  imageUrl: string;
  imageFileName: string;
  displayOrder: number;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BannerActionTarget {
  type: BannerActionType;
  banner: BannerItem;
}

export type BannerEditorMode = 'create' | 'edit' | 'restore';

export type BannerDraftStatus = 'active' | 'reserved' | 'ended' | 'incomplete';

export interface BannerEditorState {
  mode: BannerEditorMode;
  banner: BannerItem | null;
}

export interface BannerFormValues {
  title: string;
  /** '' 또는 'YYYY-MM-DDTHH:mm' */
  startAt: string;
  /** '' 또는 'YYYY-MM-DDTHH:mm' */
  endAt: string;
  isIndefinite: boolean;
  /** 진행중 배너 사이 삽입 위치 (0..otherActiveBanners.length) */
  activePositionIndex: number;
  linkUrl: string;
  openInNewTab: boolean;
  imageUrl: string;
  imageFileName: string;
}

export interface BannerOrderOption {
  index: number;
  orderNumber: number;
  label: string;
  description: string;
}
