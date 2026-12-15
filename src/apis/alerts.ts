import { axiosInstance } from '@/shared/axios/instance';
import type {
  AlertHistoryItem,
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

export const getPushNotificationHistoryAPI = async ({
  signal,
}: { signal?: AbortSignal } = {}): Promise<AlertHistoryItem[]> => {
  const { data } = await axiosInstance.get<BaseResponse<AlertHistoryItem[]>>(
    '/v1/admin/alerts',
    { signal }
  );
  if (!data.isSuccess) {
    throw new Error(data.message || '알림 발송 이력을 불러오지 못했어요.');
  }
  return data.result;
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
