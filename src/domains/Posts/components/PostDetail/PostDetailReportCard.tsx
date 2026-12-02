import { useQuery, useQueryClient } from '@tanstack/react-query';

import { ReportHistoryCard } from '@/shared/components/ReportHistoryCard';

import { INQUIRY_REPORT_CAUSE_LABELS } from '@/domains/InquiryReport/constants/inquiryReportLabels';

import { getPostReports } from '@/apis';

interface PostDetailReportCardProps {
  postId: number;
}

export default function PostDetailReportCard({
  postId,
}: PostDetailReportCardProps) {
  const queryClient = useQueryClient();
  const { data, isError, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['postReportPosts', postId],
    queryFn: () => getPostReports(postId),
    enabled: postId > 0,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });

  return (
    <ReportHistoryCard
      title='신고 내역'
      emptyMessage='신고 내역이 없습니다.'
      reportsList={(data?.reports ?? []).map((report) => ({
        reporterNickname: report.reporterNickname,
        reportedAt: report.reportedAt,
        reason: `${INQUIRY_REPORT_CAUSE_LABELS[report.reportCause as keyof typeof INQUIRY_REPORT_CAUSE_LABELS] ?? report.reportCause}${report.counted ? '' : ' (신고 수 집계 제외)'}`,
      }))}
      totalCount={data?.totalCount ?? 0}
      isLoading={isLoading}
      isError={isError}
      isFetching={isFetching}
      onRefresh={() => {
        void refetch();
        void queryClient.invalidateQueries({ queryKey: ['post', postId] });
        void queryClient.invalidateQueries({ queryKey: ['posts'] });
      }}
    />
  );
}
