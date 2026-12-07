import { useId, useState } from 'react';

import {
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';

import {
  Badge,
  Button,
  Dialog,
  Input,
  Label,
  Textarea,
} from '@/shared/components/ui';
import { getErrorMessage } from '@/shared/utils';

import {
  addPostFilterKeyword,
  getPostFilterKeywords,
  updatePostFilterKeywords,
} from '@/apis';

const POST_FILTER_KEYWORDS_QUERY_KEY = ['posts', 'filter-keywords'] as const;
const POST_FILTER_KEYWORDS_MUTATION = {
  mutationKey: ['posts', 'save-filter-keywords'],
} as const;

export function SuspiciousKeywordsDialog() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const isSaving = useIsMutating(POST_FILTER_KEYWORDS_MUTATION) > 0;

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (queryClient.isMutating(POST_FILTER_KEYWORDS_MUTATION) === 0) {
          setOpen(nextOpen);
        }
      }}
    >
      <Dialog.Trigger asChild>
        <Button
          type='button'
          variant='link'
          size='xs'
          className='h-auto p-0'
          disabled={isSaving}
        >
          등록 키워드 관리
        </Button>
      </Dialog.Trigger>
      <Dialog.Content
        className='flex max-h-[80dvh] flex-col gap-7 overflow-hidden'
        showCloseButton={!isSaving}
      >
        <Dialog.Header className='shrink-0'>
          <Dialog.Title>의심 키워드 관리</Dialog.Title>
          <Dialog.Description>
            게시글 필터링에 사용되는 키워드입니다.
          </Dialog.Description>
        </Dialog.Header>
        <PostFilterKeywordForm isSaving={isSaving} />
      </Dialog.Content>
    </Dialog>
  );
}

function PostFilterKeywordForm({ isSaving }: { isSaving: boolean }) {
  const inputId = useId();
  const queryClient = useQueryClient();
  const [keyword, setKeyword] = useState('');
  const [draft, setDraft] = useState<string | null>(null);
  const {
    data,
    isPending: isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: POST_FILTER_KEYWORDS_QUERY_KEY,
    queryFn: ({ signal }) => getPostFilterKeywords(signal),
    retry: false,
  });
  const { mutate, error, reset } = useMutation({
    ...POST_FILTER_KEYWORDS_MUTATION,
    mutationFn: ({ value, replace }: { value: string; replace: boolean }) =>
      replace ? updatePostFilterKeywords(value) : addPostFilterKeyword(value),
    onSuccess: async (keywords, { replace }) => {
      await queryClient.cancelQueries({
        queryKey: POST_FILTER_KEYWORDS_QUERY_KEY,
      });
      queryClient.setQueryData(POST_FILTER_KEYWORDS_QUERY_KEY, keywords);
      void queryClient.invalidateQueries({
        predicate: ({ queryKey: [resource, idOrPage, scope, childPage] }) =>
          typeof idOrPage === 'number' &&
          (((resource === 'posts' || resource === 'comments') &&
            typeof scope === 'object' &&
            scope !== null) ||
            (resource === 'comments' &&
              scope === 'children' &&
              typeof childPage === 'number')),
      });
      setKeyword('');
      setDraft(null);
      toast.success(
        replace ? '키워드 목록을 저장했습니다.' : '키워드를 추가했습니다.'
      );
    },
  });
  const describedBy = `${inputId}-hint${error ? ` ${inputId}-error` : ''}`;
  const clearsList = draft !== null && !draft.trim();
  const registeredKeywords = data?.match(/(?:\[[^\]]*\]|[^|])+/g) ?? [];

  return (
    <form
      className='flex min-h-0 flex-col gap-7'
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (queryClient.isMutating(POST_FILTER_KEYWORDS_MUTATION) > 0) return;
        if (draft !== null && draft !== data) {
          mutate({ value: clearsList ? '' : draft, replace: true });
        } else if (draft === null && keyword.trim()) {
          mutate({ value: keyword, replace: false });
        }
      }}
    >
      <div className='-m-1 flex min-h-0 flex-col gap-2 overflow-y-auto p-1'>
        {draft === null ? (
          <div className='flex flex-col gap-4'>
            <div className='flex flex-col gap-2'>
              <div className='flex items-center justify-between gap-2'>
                <span className='text-sm font-bold text-gray-700'>
                  등록된 키워드
                </span>
                <Button
                  type='button'
                  variant='link'
                  size='xs'
                  className='h-auto p-0'
                  disabled={
                    data === undefined || isFetching || isError || isSaving
                  }
                  onClick={() => {
                    if (data === undefined) return;
                    setDraft(data);
                    reset();
                  }}
                >
                  전체 목록 수정
                </Button>
              </div>
              {isLoading ? (
                <p role='status'>키워드를 불러오는 중입니다.</p>
              ) : isError ? (
                <div className='flex flex-col items-start gap-2 text-sm'>
                  <p role='alert'>키워드를 불러오지 못했습니다.</p>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    disabled={isFetching}
                    onClick={() => void refetch()}
                  >
                    다시 시도
                  </Button>
                </div>
              ) : registeredKeywords.length ? (
                <ul
                  aria-label='등록된 키워드'
                  className='flex max-h-48 flex-wrap content-start gap-2 overflow-y-auto'
                >
                  {registeredKeywords.map((item, index) => (
                    <li key={`${index}-${item}`} className='max-w-full'>
                      <Badge
                        variant='outline'
                        className='bg-background max-w-full text-sm wrap-anywhere whitespace-pre-wrap'
                      >
                        {item}
                      </Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className='text-muted-foreground text-sm'>
                  등록된 키워드가 없습니다.
                </p>
              )}
            </div>
            <div className='flex flex-col gap-2'>
              <Label htmlFor={inputId} className='py-0 font-bold'>
                추가할 키워드
              </Label>
              <div className='flex items-center gap-2'>
                <Input
                  id={inputId}
                  value={keyword}
                  placeholder='예: 출첵'
                  disabled={isSaving}
                  aria-invalid={Boolean(error)}
                  aria-describedby={describedBy}
                  onChange={(event) => {
                    setKeyword(event.target.value);
                    if (error) reset();
                  }}
                />
                <Button type='submit' disabled={!keyword.trim() || isSaving}>
                  {isSaving ? '추가 중' : '추가'}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <>
            <Label htmlFor={inputId} className='py-0 font-bold'>
              전체 키워드
            </Label>
            <Textarea
              id={inputId}
              value={draft}
              rows={4}
              disabled={isSaving}
              aria-invalid={Boolean(error)}
              aria-describedby={describedBy}
              onChange={(event) => {
                setDraft(event.target.value);
                if (error) reset();
              }}
            />
          </>
        )}
        <p id={`${inputId}-hint`} className='text-muted-foreground text-xs'>
          여러 키워드는 |로 구분하고, 공백이나 기호까지 키워드에 포함하려면
          대괄호로 감싸세요
          <br />
          (예: [ㅊ ㅊ], [출첵,]).
        </p>
        {error && (
          <p
            id={`${inputId}-error`}
            role='alert'
            className='text-destructive text-sm'
          >
            {getErrorMessage(
              error,
              draft === null
                ? '키워드를 추가하지 못했습니다.'
                : '키워드 목록을 저장하지 못했습니다.'
            )}
          </p>
        )}
      </div>
      {draft !== null && (
        <Dialog.Footer className='grid shrink-0 grid-cols-2 gap-3 sm:grid sm:justify-normal'>
          <Button
            type='button'
            variant='outline'
            className='h-auto min-h-9 w-full whitespace-normal'
            disabled={isSaving}
            onClick={() => {
              setDraft(null);
              reset();
            }}
          >
            취소
          </Button>
          <Button
            type='submit'
            variant={clearsList ? 'destructive' : 'default'}
            className='h-auto min-h-9 w-full whitespace-normal'
            disabled={isSaving || draft === data}
          >
            {isSaving ? '저장 중' : clearsList ? '전체 삭제' : '저장'}
          </Button>
        </Dialog.Footer>
      )}
    </form>
  );
}
