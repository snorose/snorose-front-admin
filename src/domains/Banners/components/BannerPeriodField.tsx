import type { ComponentProps } from 'react';

import { Infinity as InfinityIcon } from 'lucide-react';

import { DateTimePicker } from '@/shared/components';
import { Button, Label } from '@/shared/components/ui';

import { BANNER_FORM_TEXT } from '@/domains/Banners/constants';

type DateTimeFieldProps = Pick<
  ComponentProps<typeof DateTimePicker>,
  'date' | 'time' | 'onDateSelect' | 'onTimeChange'
>;

interface BannerPeriodFieldProps {
  isIndefinite: boolean;
  onToggleIndefinite: () => void;
  startField: DateTimeFieldProps;
  endField: DateTimeFieldProps;
}

/** 게시 기간 입력: 무기한 토글 또는 시작·종료 일시 선택 */
export function BannerPeriodField({
  isIndefinite,
  onToggleIndefinite,
  startField,
  endField,
}: BannerPeriodFieldProps) {
  return (
    <div className='flex flex-col gap-2'>
      <div className='flex items-center justify-between gap-2'>
        <Label required>{BANNER_FORM_TEXT.periodLabel}</Label>
        <Button
          type='button'
          size='sm'
          variant={isIndefinite ? 'default' : 'outline'}
          aria-pressed={isIndefinite}
          onClick={onToggleIndefinite}
        >
          <InfinityIcon aria-hidden='true' />
          {BANNER_FORM_TEXT.indefiniteButton}
        </Button>
      </div>

      {isIndefinite ? (
        <div className='border-primary/25 bg-primary/5 text-primary flex items-center gap-2 rounded-md border px-3 py-3 text-sm font-medium'>
          <InfinityIcon className='size-4' aria-hidden='true' />
          {BANNER_FORM_TEXT.indefiniteGuide}
        </div>
      ) : (
        <div className='grid gap-4 md:grid-cols-2'>
          {[
            { label: BANNER_FORM_TEXT.startAtLabel, field: startField },
            { label: BANNER_FORM_TEXT.endAtLabel, field: endField },
          ].map(({ label, field }) => (
            <DateTimePicker
              key={label}
              className='min-w-0'
              label={label}
              required
              minuteStep={5}
              date={field.date}
              time={field.time}
              onDateSelect={field.onDateSelect}
              onTimeChange={field.onTimeChange}
            />
          ))}
        </div>
      )}
    </div>
  );
}
