import { axiosInstance } from '@/shared/axios/instance';
import type { BaseResponse } from '@/shared/types';
import type {
  AdminUserExamReviewListResult,
  AdminUserListParams,
  AdminUserListResult,
  EditMemberInfo,
  MemberInfo,
} from '@/shared/types';

export const getAllUsersAPI = async (
  params: AdminUserListParams = {}
): Promise<AdminUserListResult> => {
  const response = await axiosInstance.get<BaseResponse<AdminUserListResult>>(
    `/v2/admin/users`,
    {
      params,
    }
  );
  return response.data.result;
};

export async function getMemberIdByNickname(nickname: string): Promise<string> {
  if (!nickname.trim()) throw new Error('회원 닉네임을 확인할 수 없습니다.');
  const matches = new Set<string>();
  const seen = new Set<string>();
  for (let page = 0; ; page += 1) {
    const result = await getAllUsersAPI({ keyword: nickname, page });
    const previousCount = seen.size;
    for (const member of result.data) {
      if (!member.encryptedUserId) continue;
      seen.add(member.encryptedUserId);
      if (member.nickname === nickname) matches.add(member.encryptedUserId);
    }
    if (matches.size > 1)
      throw new Error(
        '같은 닉네임의 회원이 여러 명이라 회원을 확인할 수 없습니다.'
      );
    if (!result.hasNext) break;
    if (seen.size === previousCount)
      throw new Error('회원 검색의 다음 페이지를 확인할 수 없습니다.');
  }
  const [id] = matches;
  if (!id) throw new Error('회원 정보를 찾을 수 없습니다.');
  return id;
}

export const searchUsersAPI = async (keyword: string): Promise<MemberInfo> => {
  const response = await axiosInstance.get<BaseResponse<MemberInfo>>(
    `/v1/admin/users/search`,
    {
      params: { keyword },
    }
  );
  return response.data.result;
};

export const editUsersAPI = async (
  encryptedUserId: string,
  data: Partial<EditMemberInfo>
): Promise<void> => {
  await axiosInstance.patch<BaseResponse<void>>(
    `/v1/admin/users/${encryptedUserId}`,
    data
  );
};

export const getUserDetailAPI = async (
  encryptedUserId: string
): Promise<MemberInfo> => {
  const response = await axiosInstance.get<BaseResponse<MemberInfo>>(
    `/v1/admin/users/${encryptedUserId}`
  );
  return response.data.result;
};

export const getMemberDownloadedExamReviewsAPI = async (
  encryptedUserId: string,
  page: number,
  signal?: AbortSignal
): Promise<AdminUserExamReviewListResult> => {
  const response = await axiosInstance.get<
    BaseResponse<AdminUserExamReviewListResult>
  >(`/v1/admin/users/${encodeURIComponent(encryptedUserId)}/exam-reviews`, {
    params: { page },
    signal,
  });
  return response.data.result;
};
