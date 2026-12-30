import { Button, Dialog } from '@/shared/components/ui';

import {
  BANNER_EDITOR_COPY,
  BANNER_FORM_TEXT,
} from '@/domains/Banners/constants';
import { useBannerEditorForm } from '@/domains/Banners/hooks';
import type {
  BannerEditorMode,
  BannerFormValues,
  BannerItem,
} from '@/domains/Banners/types';

import { BannerDisplayOrderField } from './BannerDisplayOrderField';
import { BannerImageField } from './BannerImageField';
import { BannerLinkField } from './BannerLinkField';
import { BannerPeriodField } from './BannerPeriodField';
import { BannerTitleField } from './BannerTitleField';

interface BannerEditorDialogProps {
  open: boolean;
  mode: BannerEditorMode;
  banner: BannerItem | null;
  activeAndReserved: BannerItem[];
  now: Date;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: BannerFormValues) => void;
}

/** 배너 등록·수정·복구 모달. 동작은 useBannerEditorForm, 화면은 필드 컴포넌트가 맡습니다. */
export function BannerEditorDialog({
  onOpenChange,
  ...formParams
}: BannerEditorDialogProps) {
  const { open, mode } = formParams;
  const form = useBannerEditorForm(formParams);
  const { values, updateValue, imageField } = form;
  const copy = BANNER_EDITOR_COPY[mode];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Dialog.Content className='max-h-[90vh] overflow-x-hidden overflow-y-auto sm:max-w-[760px]'>
        <Dialog.Header>
          <Dialog.Title>{copy.title}</Dialog.Title>
          <Dialog.Description>{copy.description}</Dialog.Description>
        </Dialog.Header>

        <div className='flex min-w-0 flex-col gap-5'>
          <BannerTitleField
            value={values.title}
            onChange={(title) => updateValue('title', title)}
          />

          <BannerPeriodField
            isIndefinite={values.isIndefinite}
            onToggleIndefinite={() =>
              updateValue('isIndefinite', !values.isIndefinite)
            }
            startField={form.startField}
            endField={form.endField}
          />

          <BannerDisplayOrderField
            mode={mode}
            draftStatus={form.draftStatus}
            options={form.orderOptions}
            selectedIndex={values.activePositionIndex}
            onSelect={(index) => updateValue('activePositionIndex', index)}
          />

          <BannerLinkField
            linkUrl={values.linkUrl}
            openInNewTab={values.openInNewTab}
            onLinkUrlChange={(linkUrl) => updateValue('linkUrl', linkUrl)}
            onOpenInNewTabChange={(checked) =>
              updateValue('openInNewTab', checked)
            }
          />

          <BannerImageField
            title={values.title}
            imageUrl={values.imageUrl}
            imageFileName={values.imageFileName}
            {...imageField}
          />
        </div>

        <Dialog.Footer>
          <Button
            type='button'
            variant='outline'
            onClick={() => onOpenChange(false)}
          >
            {BANNER_FORM_TEXT.cancelButton}
          </Button>
          <Button type='button' onClick={form.handleSave}>
            {BANNER_FORM_TEXT.saveButton}
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  );
}
