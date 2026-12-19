import { Input, Label } from '@/shared/components/ui';

import { BANNER_FORM_TEXT } from '@/domains/Banners/constants';

interface BannerTitleFieldProps {
  value: string;
  onChange: (title: string) => void;
}

/** 배너명 입력 (필수) */
export function BannerTitleField({ value, onChange }: BannerTitleFieldProps) {
  return (
    <div className='flex flex-col gap-1'>
      <Label htmlFor='banner-title' required>
        {BANNER_FORM_TEXT.titleLabel}
      </Label>
      <Input
        id='banner-title'
        placeholder={BANNER_FORM_TEXT.titlePlaceholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
