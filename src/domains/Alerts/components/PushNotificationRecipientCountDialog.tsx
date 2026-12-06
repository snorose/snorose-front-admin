import { useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import { Button, Dialog } from '@/shared/components/ui';

import { getPushNotificationRecipientCountAPI } from '@/apis';

function RecipientCount({ isMarketing }: { isMarketing: boolean }) {
  const { data, isFetching, isError } = useQuery({
    queryKey: ['pushNotificationRecipientCount', isMarketing],
    queryFn: ({ signal }) =>
      getPushNotificationRecipientCountAPI(isMarketing, signal),
    refetchOnMount: 'always',
    retry: false,
  });

  return (
    <p role='status' className='text-sm'>
      {isFetching ? (
        '발송 인원을 조회하고 있어요.'
      ) : isError || data === undefined ? (
        '발송 인원을 조회하지 못했어요. 잠시 후 다시 조회해 주세요.'
      ) : (
        <strong>예상 발송 인원 {data.toLocaleString('ko-KR')}명</strong>
      )}
    </p>
  );
}

export function PushNotificationRecipientCountDialog({
  isMarketing,
}: {
  isMarketing: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button type='button' variant='outline' size='sm'>
          전체 발송 인원 조회
        </Button>
      </Dialog.Trigger>
      <Dialog.Content showCloseButton={false}>
        <Dialog.Header>
          <Dialog.Title>전체 발송 인원 조회</Dialog.Title>
          <Dialog.Description>
            {isMarketing ? '광고성' : '정보성'} 알림 기준
          </Dialog.Description>
        </Dialog.Header>
        {open && <RecipientCount isMarketing={isMarketing} />}
        <Dialog.Footer>
          <Dialog.Close asChild>
            <Button type='button' variant='outline'>
              닫기
            </Button>
          </Dialog.Close>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  );
}
