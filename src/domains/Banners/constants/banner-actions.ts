import type { BannerActionType } from '../types';

export interface BannerActionMeta {
  title: string;
  description: string;
  confirmText: string;
  successMessage: string;
}

export const BANNER_ACTION_META: Record<BannerActionType, BannerActionMeta> = {
  end: {
    title: '배너를 종료할까요?',
    description:
      '종료 처리하면 현재 시각으로 게시가 종료되며 종료 · 취소 목록으로 이동합니다.',
    confirmText: '종료',
    successMessage: '배너가 종료되었습니다.',
  },
  cancel: {
    title: '예약 배너를 취소할까요?',
    description:
      '취소 처리해도 원래 예약된 게시 기간은 유지되며 종료 · 취소 목록으로 이동합니다.',
    confirmText: '취소 처리',
    successMessage: '예약 배너가 취소되었습니다.',
  },
  delete: {
    title: '배너를 삭제할까요?',
    description: '삭제한 배너는 복구할 수 없습니다.',
    confirmText: '삭제',
    successMessage: '배너가 삭제되었습니다.',
  },
};

export const BANNER_REORDER_TEXT = {
  confirmMessage: '순서가 변경되었습니다. 저장하시겠습니까?',
  cancelButton: '취소',
  confirmButton: '확인',
  savedToast: '배너 노출 순서가 저장되었습니다.',
} as const;

export const BANNER_MODAL_CLOSE_TEXT = '닫기';
