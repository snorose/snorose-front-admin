import { axiosInstance } from '@/shared/axios/instance';
import type { BaseResponse } from '@/shared/types';

import type { FaqInput, FaqPage, FaqResult } from '@/domains/Faqs/types';

const FAQ_ENDPOINT = '/v1/admin/support/faq';

function unwrap<T>(response: BaseResponse<T>): T {
  if (!response.isSuccess) throw new Error(response.message);
  return response.result;
}

export type AdminFaqListParams = { page?: number; category?: string };

export async function getAdminFaqs(
  params: AdminFaqListParams = {},
  signal?: AbortSignal
): Promise<FaqPage> {
  const { data } = await axiosInstance.get<BaseResponse<FaqPage>>(
    FAQ_ENDPOINT,
    { params: { page: 0, ...params }, ...(signal ? { signal } : {}) }
  );
  return unwrap(data);
}

export async function createAdminFaq(input: FaqInput): Promise<FaqResult> {
  const { data } = await axiosInstance.post<BaseResponse<FaqResult>>(
    FAQ_ENDPOINT,
    input
  );
  return unwrap(data);
}

export async function updateAdminFaq(
  faqId: number,
  input: FaqInput
): Promise<FaqResult> {
  const { data } = await axiosInstance.patch<BaseResponse<FaqResult>>(
    `${FAQ_ENDPOINT}/${faqId}`,
    input
  );
  return unwrap(data);
}

export async function deleteAdminFaq(faqId: number): Promise<FaqResult> {
  const { data } = await axiosInstance.delete<BaseResponse<FaqResult>>(
    `${FAQ_ENDPOINT}/${faqId}`
  );
  return unwrap(data);
}
