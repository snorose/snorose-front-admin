import { Checkbox, Input, Label } from '@/shared/components/ui';

import { BANNER_FORM_TEXT } from '@/domains/Banners/constants';

interface BannerLinkFieldProps {
  linkUrl: string;
  openInNewTab: boolean;
  onLinkUrlChange: (linkUrl: string) => void;
  onOpenInNewTabChange: (openInNewTab: boolean) => void;
}

/** 링크 URL(선택 입력)과 새 창 열기 옵션 */
export function BannerLinkField({
  linkUrl,
  openInNewTab,
  onLinkUrlChange,
  onOpenInNewTabChange,
}: BannerLinkFieldProps) {
  return (
    <div className='flex flex-col gap-2'>
      <Label htmlFor='banner-link-url'>
        {BANNER_FORM_TEXT.linkUrlLabel}{' '}
        <span className='text-muted-foreground font-normal'>
          {BANNER_FORM_TEXT.optionalLabel}
        </span>
      </Label>
      <Input
        id='banner-link-url'
        placeholder={BANNER_FORM_TEXT.linkUrlPlaceholder}
        value={linkUrl}
        onChange={(event) => onLinkUrlChange(event.target.value)}
      />
      <div className='flex items-center gap-2'>
        <Checkbox
          id='banner-open-in-new-tab'
          checked={openInNewTab}
          onCheckedChange={(checked) => onOpenInNewTabChange(checked === true)}
        />
        <Label htmlFor='banner-open-in-new-tab' className='font-normal'>
          {BANNER_FORM_TEXT.openInNewTabLabel}
        </Label>
      </div>
    </div>
  );
}
