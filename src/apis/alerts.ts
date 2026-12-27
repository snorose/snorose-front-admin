import { axiosInstance } from '@/shared/axios/instance';
import type {
  AlertHistoryItem,
  AlertHistoryPage,
  BaseResponse,
  PushNotification,
  PushNotificationRecipientCountParams,
} from '@/shared/types';

export const getPushNotificationRecipientCountAPI = async (
  params: PushNotificationRecipientCountParams,
  signal?: AbortSignal
): Promise<number> => {
  const { data } = await axiosInstance.get<BaseResponse<number>>(
    '/v1/admin/alerts/count',
    { params, signal }
  );
  if (!data.isSuccess) {
    throw new Error(data.message || '발송 대상 인원을 조회하지 못했어요.');
  }
  return data.result;
};

export const postPushNotificationAPI = async (
  data: PushNotification
): Promise<void> => {
  const response = await axiosInstance.post<BaseResponse<string>>(
    '/v1/admin/alerts',
    data
  );
  if (!response.data.isSuccess) {
    throw new Error(response.data.message || '알림 발송 요청에 실패했어요.');
  }
};

export const getPushNotificationHistoryAPI = async (
  page: number,
  signal?: AbortSignal
): Promise<AlertHistoryPage> => {
  const { data } = await axiosInstance.get<
    BaseResponse<AlertHistoryPage | AlertHistoryItem[]>
  >('/v1/admin/alerts', { params: { page: page - 1 }, signal });

  if (!data.isSuccess) {
    throw new Error(data.message || '알림 발송 이력을 불러오지 못했어요.');
  }

  const result = data.result;
  // 페이지네이션이 배포되기 전 서버의 배열 응답도 표시한다.
  if (Array.isArray(result)) {
    return {
      data: result,
      hasNext: false,
      totalPage: result.length > 0 ? 1 : 0,
      totalCount: result.length,
      currentCount: result.length,
    };
  }

  return result;
};

export const patchPushNotificationAPI = async (
  historyId: number,
  request: PushNotification & { scheduledAt: string | null }
): Promise<void> => {
  const { data } = await axiosInstance.patch<BaseResponse<string>>(
    `/v1/admin/alerts/${historyId}`,
    request
  );
  if (!data.isSuccess) {
    throw new Error(data.message || '알림 예약 수정에 실패했어요.');
  }
};

export const cancelPushNotificationAPI = async (
  historyId: number
): Promise<void> => {
  const { data } = await axiosInstance.patch<BaseResponse<string>>(
    `/v1/admin/alerts/${historyId}/cancel`
  );
  if (!data.isSuccess) {
    throw new Error(data.message || '알림 예약 취소에 실패했어요.');
  }
};
