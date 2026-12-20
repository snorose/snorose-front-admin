import { useId, useState } from 'react';

import { toast } from 'sonner';

import { DateTimePicker, SectionTitle } from '@/shared/components';
import { Button, Input, Label } from '@/shared/components/ui';
import { useDateTimeField } from '@/shared/hooks';
import { getErrorMessage } from '@/shared/utils';

import { createExamReviewPeriodRequest } from '@/domains/Reviews/utils';

import { postExamReviewPeriodAPI } from '@/apis';

interface ExamReviewPeriodScheduleFormProps {
  onSuccess: () => void;
}

export function ExamReviewPeriodScheduleForm({
  onSuccess,
}: ExamReviewPeriodScheduleFormProps) {
  const titleId = useId();
  const [title, setTitle] = useState('');

  const startDateTime = useDateTimeField();
  const endDateTime = useDateTimeField();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTitle(e.target.value);
  };

  const handleResetButtonClick = () => {
    setTitle('');
    startDateTime.reset();
    endDateTime.reset();
  };

  const handleCreateButtonClick = async () => {
    if (
      title === '' ||
      startDateTime.dateTime === '' ||
      endDateTime.dateTime === ''
    ) {
      toast.error('모든 필수 항목을 입력해주세요.');
      return;
    }

    try {
      await postExamReviewPeriodAPI(
        createExamReviewPeriodRequest({
          title,
          startAt: startDateTime.dateTime,
          endAt: endDateTime.dateTime,
        })
      );
      toast.success('시험 후기 작성 기간 생성이 완료되었어요.');
      handleResetButtonClick();
      onSuccess();
    } catch (error: unknown) {
      toast.error(
        getErrorMessage(error, '시험 후기 작성 기간 생성에 실패했습니다.')
      );
    }
  };

  // 날짜/시간 입력 필드 설정
  const dateTimeFields = [
    {
      label: '시작 일시',
      date: startDateTime.date,
      time: startDateTime.time,
      onDateSelect: startDateTime.onDateSelect,
      onTimeChange: startDateTime.onTimeChange,
      datePlaceholder: '시작 날짜 선택',
    },
    {
      label: '종료 일시',
      date: endDateTime.date,
      time: endDateTime.time,
      onDateSelect: endDateTime.onDateSelect,
      onTimeChange: endDateTime.onTimeChange,
      datePlaceholder: '종료 날짜 선택',
    },
  ];

  return (
    <section className='flex flex-col gap-4'>
      <article className='flex w-full flex-col gap-1'>
        <SectionTitle>시험 후기 작성 기간 생성</SectionTitle>
        <div className='@container flex w-full flex-col gap-4 rounded-lg border p-4 pb-5'>
          <div className='flex flex-col gap-1'>
            <Label htmlFor={titleId} required>
              기간 제목
            </Label>
            <Input
              type='text'
              id={titleId}
              placeholder='예: 2026-1학기 중간고사'
              value={title}
              onChange={handleInputChange}
            />
          </div>

          <div className='grid gap-4 sm:grid-cols-2'>
            {dateTimeFields.map((field, index) => (
              <DateTimePicker
                key={index}
                label={field.label}
                minuteStep={5}
                date={field.date}
                time={field.time}
                onDateSelect={field.onDateSelect}
                onTimeChange={field.onTimeChange}
                datePlaceholder={field.datePlaceholder}
                required
              />
            ))}
          </div>

          <div className='flex justify-end gap-2'>
            <Button
              type='button'
              size='sm'
              variant='outline'
              className='h-9 min-w-24 flex-1 shadow-none @md:flex-none'
              onClick={handleResetButtonClick}
            >
              입력 초기화
            </Button>
            <Button
              type='button'
              size='sm'
              variant='default'
              className='h-9 min-w-24 flex-1 shadow-none @md:flex-none'
              onClick={handleCreateButtonClick}
            >
              생성
            </Button>
          </div>
        </div>
      </article>
    </section>
  );
}
