import { Plus } from 'lucide-react';
import { toast } from 'sonner';

import { PageHeader } from '@/shared/components';
import { Button } from '@/shared/components/ui';

import {
  BannerActionConfirmModal,
  BannerActiveTable,
  BannerClosedTable,
} from '@/domains/Banners/components';
import { BANNER_PAGE_TEXT } from '@/domains/Banners/constants';
import { useBannerActions, useBanners } from '@/domains/Banners/hooks';

// TODO: 3단계에서 등록/수정/복구 모달 연결
const notifyNotReady = () => toast.info(BANNER_PAGE_TEXT.notReadyToast);

export default function BannerManagementPage() {
  const { setBanners, activeAndReserved, closed, now } = useBanners();
  const {
    actionTarget,
    openActionModal,
    closeActionModal,
    confirmAction,
    saveOrder,
  } = useBannerActions(setBanners);

  return (
    <div className='flex w-full flex-col gap-6'>
      <PageHeader
        title={BANNER_PAGE_TEXT.title}
        description={BANNER_PAGE_TEXT.description}
      />

      <div className='flex gap-2'>
        <Button type='button' className='gap-2' onClick={notifyNotReady}>
          <Plus className='size-4' aria-hidden='true' />
          {BANNER_PAGE_TEXT.createButton}
        </Button>
      </div>

      <BannerActiveTable
        banners={activeAndReserved}
        now={now}
        onEdit={notifyNotReady}
        onEnd={openActionModal('end')}
        onCancel={openActionModal('cancel')}
        onSaveOrder={saveOrder}
      />
      <BannerClosedTable
        banners={closed}
        now={now}
        onEdit={notifyNotReady}
        onRestore={notifyNotReady}
        onDelete={openActionModal('delete')}
      />

      <BannerActionConfirmModal
        target={actionTarget}
        onConfirm={confirmAction}
        onClose={closeActionModal}
      />
    </div>
  );
}
