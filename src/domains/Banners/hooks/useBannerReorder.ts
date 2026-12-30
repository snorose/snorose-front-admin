import { type DragEvent, useEffect, useRef, useState } from 'react';

import type { BannerItem } from '@/domains/Banners/types';
import { reorderActiveBanners } from '@/domains/Banners/utils';

/** 저장 전 순서. 어떤 배너 구성을 기준으로 만든 순서인지 baseKey로 함께 기억한다. */
interface OrderDraft {
  baseKey: string;
  ids: number[];
}

function toIdSetKey(ids: number[]) {
  return [...ids].sort((a, b) => a - b).join(',');
}

function isSameOrder(a: number[], b: number[]) {
  return a.length === b.length && a.every((id, index) => id === b[index]);
}

/**
 * 그립 핸들 전용 드래그 순서 변경 훅.
 * 핸들을 누른 행만 드래그할 수 있고, 저장 전까지는 draft 순서로 화면에 반영합니다.
 */
export function useBannerReorder(
  banners: BannerItem[],
  onSaveOrder?: (orderedIds: number[]) => void
) {
  const [draft, setDraft] = useState<OrderDraft | null>(null);
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [dragOverId, setDragOverId] = useState<number | null>(null);
  const dragArmedIdRef = useRef<number | null>(null);

  useEffect(() => {
    const disarm = () => {
      dragArmedIdRef.current = null;
    };

    window.addEventListener('mouseup', disarm);
    return () => window.removeEventListener('mouseup', disarm);
  }, []);

  const baseIds = banners.map((banner) => banner.id);
  const baseKey = toIdSetKey(baseIds);
  // 종료·취소 등으로 배너 구성이 바뀌면 이전 draft는 무시한다.
  const draftIds = draft?.baseKey === baseKey ? draft.ids : null;
  const orderedIds = draftIds ?? baseIds;
  const hasPendingOrderChange =
    draftIds !== null && !isSameOrder(draftIds, baseIds);

  const bannerById = new Map(banners.map((banner) => [banner.id, banner]));
  const orderedBanners = orderedIds.flatMap((id) => bannerById.get(id) ?? []);

  const resetDragState = () => {
    dragArmedIdRef.current = null;
    setDraggingId(null);
    setDragOverId(null);
  };

  const getHandleProps = (bannerId: number) => ({
    'data-drag-handle': 'true',
    onMouseDown: () => {
      dragArmedIdRef.current = bannerId;
    },
    onMouseUp: () => {
      dragArmedIdRef.current = null;
    },
  });

  const getRowDragProps = (bannerId: number) => ({
    draggable: true,
    onDragStart: (event: DragEvent) => {
      if (dragArmedIdRef.current !== bannerId) {
        event.preventDefault();
        return;
      }
      setDraggingId(bannerId);
      event.dataTransfer?.setData('text/plain', String(bannerId));
    },
    onDragOver: (event: DragEvent) => {
      if (draggingId === null) return;
      event.preventDefault();
      setDragOverId(bannerId);
    },
    onDrop: (event: DragEvent) => {
      event.preventDefault();
      if (draggingId !== null && draggingId !== bannerId) {
        setDraft({
          baseKey,
          ids: reorderActiveBanners(orderedIds, draggingId, bannerId),
        });
      }
      resetDragState();
    },
    onDragEnd: resetDragState,
  });

  return {
    orderedBanners,
    draggingId,
    dragOverId,
    hasPendingOrderChange,
    getHandleProps,
    getRowDragProps,
    cancelOrder: () => setDraft(null),
    confirmOrder: () => {
      onSaveOrder?.(orderedIds);
      setDraft(null);
    },
  };
}
