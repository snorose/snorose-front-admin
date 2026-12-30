import { Check, X } from 'lucide-react';

import { Button } from '@/shared/components/ui';

import { BANNER_REORDER_TEXT } from '@/domains/Banners/constants';

interface BannerOrderConfirmBarProps {
  onCancel: () => void;
  onConfirm: () => void;
}

/** 드래그로 바뀐 노출 순서를 저장할지 묻는 확인 바 */
export function BannerOrderConfirmBar({
  onCancel,
  onConfirm,
}: BannerOrderConfirmBarProps) {
  return (
    <div
      role='status'
      className='flex items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900'
    >
      <p>{BANNER_REORDER_TEXT.confirmMessage}</p>
      <div className='flex gap-2'>
        <Button type='button' variant='outline' size='sm' onClick={onCancel}>
          <X aria-hidden='true' />
          {BANNER_REORDER_TEXT.cancelButton}
        </Button>
        <Button type='button' size='sm' onClick={onConfirm}>
          <Check aria-hidden='true' />
          {BANNER_REORDER_TEXT.confirmButton}
        </Button>
      </div>
    </div>
  );
}
