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
  await axiosInstance.post<BaseResponse<void>>('/v1/admin/alerts', data);
};
