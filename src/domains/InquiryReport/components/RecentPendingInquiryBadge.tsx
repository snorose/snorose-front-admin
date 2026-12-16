import { Badge } from '@/shared/components/ui';

import { useRecentPendingInquiryCount } from '@/domains/InquiryReport/hooks';

export function RecentPendingInquiryBadge() {
  const { data: count, isError } = useRecentPendingInquiryCount();
  if (!count) return null;

  const label = `최근 24시간 내 답변 전 문의 및 신고 ${count}건`;
  const description = isError
    ? `${label} (갱신 실패로 마지막 정상 조회 개수를 표시합니다.)`
    : label;

  return (
    <Badge
      variant='destructive'
      size='count'
      className='ml-auto'
      aria-label={description}
      title={description}
    >
      {count > 99 ? '99+' : count}
    </Badge>
  );
}
