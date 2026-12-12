import { axiosInstance } from '@/shared/axios/instance';
import type { BaseResponse, PushNotification } from '@/shared/types';

export const getPushNotificationRecipientCountAPI = async (
  isMarketing: boolean,
  signal?: AbortSignal
): Promise<number> => {
  const response = await axiosInstance.get<BaseResponse<number>>(
    '/v1/admin/alerts/count',
    { params: { isMarketing }, signal }
  );
  return response.data.result;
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
