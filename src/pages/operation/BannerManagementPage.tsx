import { Plus } from 'lucide-react';

import { PageHeader } from '@/shared/components';
import { Button } from '@/shared/components/ui';

import {
  BannerActionConfirmModal,
  BannerActiveTable,
  BannerClosedTable,
  BannerEditorDialog,
} from '@/domains/Banners/components';
import { BANNER_PAGE_TEXT } from '@/domains/Banners/constants';
import {
  useBannerActions,
  useBannerEditor,
  useBanners,
} from '@/domains/Banners/hooks';

export default function BannerManagementPage() {
  const { setBanners, activeAndReserved, closed, now } = useBanners();
  const actions = useBannerActions(setBanners);
  const editor = useBannerEditor(setBanners);
  const { editorState } = editor;

  return (
    <div className='flex w-full flex-col gap-6'>
      <PageHeader
        title={BANNER_PAGE_TEXT.title}
        description={BANNER_PAGE_TEXT.description}
      />

      <div className='flex gap-2'>
        <Button
          type='button'
          className='gap-2'
          onClick={() => editor.openEditor('create')()}
        >
          <Plus className='size-4' aria-hidden='true' />
          {BANNER_PAGE_TEXT.createButton}
        </Button>
      </div>

      <BannerActiveTable
        banners={activeAndReserved}
        now={now}
        onEdit={editor.openEditor('edit')}
        onEnd={actions.openActionModal('end')}
        onCancel={actions.openActionModal('cancel')}
        onSaveOrder={actions.saveOrder}
      />
      <BannerClosedTable
        banners={closed}
        now={now}
        onEdit={editor.openEditor('edit')}
        onRestore={editor.openEditor('restore')}
        onDelete={actions.openActionModal('delete')}
      />

      <BannerEditorDialog
        open={editorState !== null}
        mode={editorState?.mode ?? 'create'}
        banner={editorState?.banner ?? null}
        activeAndReserved={activeAndReserved}
        now={now}
        onOpenChange={(open) => !open && editor.closeEditor()}
        onSubmit={editor.submitEditor}
      />
      <BannerActionConfirmModal
        target={actions.actionTarget}
        onConfirm={actions.confirmAction}
        onClose={actions.closeActionModal}
      />
    </div>
  );
}
