import type { StatusBadgeTone } from '@/shared/components';

import type { BannerStatus } from '../types';

export const BANNER_STATUS_META: Record<
  BannerStatus,
  { label: string; tone: StatusBadgeTone }
> = {
  active: { label: '진행중', tone: 'info' },
  reserved: { label: '예약', tone: 'warning' },
  ended: { label: '종료', tone: 'neutral' },
  cancelled: { label: '취소', tone: 'danger' },
};

export const BANNER_PAGE_TEXT = {
  title: '배너 관리',
  description:
    '홈페이지 메인 상단에 노출되는 배너 이미지와 게시 기간을 관리할 수 있어요.',
  createButton: '새 배너 등록',
  notReadyToast: '아직 준비 중인 기능이에요.',
} as const;

export const BANNER_TABLE_TEXT = {
  activeSectionAriaLabel: '진행중 · 예약 배너',
  activeSectionTitle: '진행중 · 예약',
  dragHint: '드래그로 순서를 조정할 수 있어요',
  activeEmptyMessage: '진행중이거나 예약된 배너가 없습니다.',
  closedSectionAriaLabel: '종료 · 취소 배너',
  closedSectionTitle: '종료 · 취소',
  closedEmptyMessage: '종료되거나 취소된 배너가 없습니다.',
  dragHandleLabel: '순서 이동 핸들',
  rowMenuLabel: '배너 메뉴 열기',
  noOrderSymbol: '—',
  actions: {
    edit: '수정',
    end: '종료',
    cancel: '취소',
    restore: '복구',
    delete: '삭제',
  },
} as const;

export interface BannerTableColumn {
  key: string;
  label: string;
  srOnly?: boolean;
  headClassName?: string;
}

export const ACTIVE_BANNER_COLUMNS: readonly BannerTableColumn[] = [
  { key: 'drag', label: '순서 이동', srOnly: true, headClassName: 'w-10' },
  { key: 'order', label: '노출 순서', headClassName: 'text-center' },
  { key: 'status', label: '상태', headClassName: 'text-center' },
  { key: 'title', label: '배너명' },
  { key: 'period', label: '게시 기간', headClassName: 'text-center' },
  { key: 'createdAt', label: '생성 일시', headClassName: 'text-center' },
  { key: 'updatedAt', label: '수정 일시', headClassName: 'text-center' },
  { key: 'actions', label: '관리', headClassName: 'text-center' },
];

export const CLOSED_BANNER_COLUMNS: readonly BannerTableColumn[] = [
  { key: 'status', label: '상태', headClassName: 'text-center' },
  { key: 'title', label: '배너명' },
  { key: 'period', label: '게시 기간', headClassName: 'text-center' },
  { key: 'createdAt', label: '생성 일시', headClassName: 'text-center' },
  { key: 'updatedAt', label: '수정 일시', headClassName: 'text-center' },
  { key: 'actions', label: '관리', headClassName: 'text-center' },
];
