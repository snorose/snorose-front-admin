import { useQuery } from '@tanstack/react-query';

import {
  type AdminInquiryListParams,
  getAdminInquiriesAPI,
} from '@/apis/inquiries';

type InquiryListFilters = Pick<
  AdminInquiryListParams,
  'page' | 'searchKey' | 'group' | 'subGroup' | 'status'
>;

export const useInquiryList = (filters: InquiryListFilters = {}) => {
  return useQuery({
    queryKey: ['inquiries', filters],
    queryFn: ({ signal }) =>
      getAdminInquiriesAPI({ page: 0, ...filters }, signal),
  });
};
