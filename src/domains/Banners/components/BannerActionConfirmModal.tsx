import { ConfirmModal } from '@/shared/components/ui';

import {
  BANNER_ACTION_META,
  BANNER_MODAL_CLOSE_TEXT,
} from '@/domains/Banners/constants';
import type { BannerActionTarget } from '@/domains/Banners/types';

interface BannerActionConfirmModalProps {
  target: BannerActionTarget | null;
  onConfirm: (target: BannerActionTarget) => void;
  onClose: () => void;
}

/** 종료·취소·삭제 확인 모달. 문구는 BANNER_ACTION_META에서 가져옵니다. */
export function BannerActionConfirmModal({
  target,
  onConfirm,
  onClose,
}: BannerActionConfirmModalProps) {
  const meta = target && BANNER_ACTION_META[target.type];

  return (
    <ConfirmModal
      isOpen={target !== null}
      title={meta?.title ?? ''}
      description={meta?.description}
      confirmText={meta?.confirmText}
      confirmVariant='destructive'
      closeText={BANNER_MODAL_CLOSE_TEXT}
      onConfirm={() => target && onConfirm(target)}
      onClose={onClose}
    >
      <p className='text-sm break-words text-gray-700'>
        {target?.banner.title}
      </p>
    </ConfirmModal>
  );
}
