import { useQuery } from '@tanstack/react-query';

import { getAdminInquiryNewStatusAPI } from '@/apis/inquiries';

const REFRESH_INTERVAL_MS = 60_000;

export function useRecentPendingInquiryCount() {
  return useQuery({
    // 답변 등록·삭제 및 상태 변경 시 기존 목록과 함께 갱신한다.
    queryKey: ['inquiries', 'recent-pending-count'],
    queryFn: async ({ signal }) => {
      const { newCount } = await getAdminInquiryNewStatusAPI(signal);
      return newCount;
    },
    staleTime: 0,
    refetchInterval: REFRESH_INTERVAL_MS,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  });
}
