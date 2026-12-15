import { useQuery } from '@tanstack/react-query';

import { Button } from '@/shared/components/ui';
import type { PushNotificationRecipientCountParams } from '@/shared/types';

import { getPushNotificationRecipientCountAPI } from '@/apis';

export function PushNotificationRecipientCount({
  params,
}: {
  params: PushNotificationRecipientCountParams;
}) {
  const count = useQuery({
    queryKey: ['pushNotificationRecipientCount', params],
    queryFn: ({ signal }) =>
      getPushNotificationRecipientCountAPI(params, signal),
    staleTime: 0,
    retry: false,
  });

  return (
    <div className='flex flex-wrap items-center justify-between gap-2'>
      <p role='status' className='text-sm'>
        {count.isFetching ? (
          '발송 대상 인원을 조회하고 있어요.'
        ) : count.isError || count.data === undefined ? (
          '발송 대상 인원을 조회하지 못했어요.'
        ) : (
          <>
            <strong>
              예상 발송 대상 {count.data.toLocaleString('ko-KR')}명
            </strong>
            <span className='text-muted-foreground ml-2 text-xs'>
              {params.isMarketing ? '광고성 기준' : '정보성 기준'}
            </span>
          </>
        )}
      </p>
      {count.isError && (
        <Button
          type='button'
          variant='outline'
          size='sm'
          onClick={() => void count.refetch()}
        >
          다시 조회
        </Button>
      )}
    </div>
  );
}
