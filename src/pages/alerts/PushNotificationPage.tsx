import { useQueryClient } from '@tanstack/react-query';

import { PageHeader } from '@/shared/components';

import {
  PushNotificationForm,
  PushNotificationHistorySection,
} from '@/domains/Alerts/components';
import { PUSH_NOTIFICATION_HISTORY_QUERY_KEY } from '@/domains/Alerts/constants';

export default function PushNotificationPage() {
  const queryClient = useQueryClient();

  return (
    <div className='flex w-full flex-col gap-6'>
      <PageHeader
        title='푸시 알림 전송'
        description='푸시 알림을 허용한 회원을 대상으로 전송할 수 있어요.'
      />
      <PushNotificationForm
        onSaved={() => {
          void queryClient.invalidateQueries({
            queryKey: PUSH_NOTIFICATION_HISTORY_QUERY_KEY,
          });
        }}
      />
      <PushNotificationHistorySection />
    </div>
  );
}
