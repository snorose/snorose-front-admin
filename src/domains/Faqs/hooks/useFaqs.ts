import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type AdminFaqListParams,
  createAdminFaq,
  deleteAdminFaq,
  getAdminFaqs,
  updateAdminFaq,
} from '@/apis/faqs';

import type { FaqInput, FaqPage } from '../types';

const FAQ_QUERY_KEY = ['adminFaqs'] as const;

export function useFaqs(params: AdminFaqListParams = {}) {
  const queryClient = useQueryClient();
  const listQuery = useQuery({
    queryKey: [...FAQ_QUERY_KEY, params],
    queryFn: ({ signal }) => getAdminFaqs(params, signal),
  });
  const refreshList = () =>
    queryClient.invalidateQueries({ queryKey: FAQ_QUERY_KEY });

  const saveMutation = useMutation({
    mutationFn: ({ faqId, input }: { faqId?: number; input: FaqInput }) =>
      faqId === undefined
        ? createAdminFaq(input)
        : updateAdminFaq(faqId, input),
    onSuccess: refreshList,
  });
  const deleteMutation = useMutation({
    mutationFn: (faqId: number) => deleteAdminFaq(faqId),
    onSuccess: refreshList,
  });

  const existingCategories = [
    ...new Set(
      queryClient
        .getQueriesData<FaqPage>({ queryKey: FAQ_QUERY_KEY })
        .flatMap(
          ([, page]) =>
            page?.data?.map((faq) => faq.faqCategory).filter(Boolean) ?? []
        )
    ),
  ];

  return { listQuery, saveMutation, deleteMutation, existingCategories };
}
