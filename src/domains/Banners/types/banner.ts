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
