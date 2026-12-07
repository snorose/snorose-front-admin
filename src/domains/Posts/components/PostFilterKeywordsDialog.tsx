import { useId, useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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

export default function PostFilterKeywordsDialog() {
  return (
    <Dialog>
      <Dialog.Trigger asChild>
        <Button type='button' variant='link' size='xs' className='h-auto p-0'>
          등록 키워드 관리
        </Button>
      </Dialog.Trigger>
      <Dialog.Content className='flex max-h-[80dvh] flex-col overflow-hidden'>
        <Dialog.Header className='shrink-0'>
          <Dialog.Title>의심 키워드 관리</Dialog.Title>
          <Dialog.Description>
            게시글 필터링에 사용되는 키워드입니다.
          </Dialog.Description>
        </Dialog.Header>
        <PostFilterKeywordForm />
      </Dialog.Content>
    </Dialog>
  );
}

function PostFilterKeywordForm() {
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
  const { mutate, isPending, error, reset } = useMutation({
    mutationFn: ({ value, replace }: { value: string; replace: boolean }) =>
      replace ? updatePostFilterKeywords(value) : addPostFilterKeyword(value),
    onSuccess: async (keywords, { replace }) => {
      await queryClient.cancelQueries({
        queryKey: POST_FILTER_KEYWORDS_QUERY_KEY,
      });
      queryClient.setQueryData(POST_FILTER_KEYWORDS_QUERY_KEY, keywords);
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
      className='flex min-h-0 flex-col gap-3 overflow-y-auto p-1'
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (isPending) return;
        if (draft !== null && draft !== data) {
          mutate({ value: clearsList ? '' : draft, replace: true });
        } else if (draft === null && keyword.trim()) {
          mutate({ value: keyword, replace: false });
        }
      }}
    >
      {draft === null ? (
        <>
          <div className='flex items-center justify-between gap-2'>
            <span className='text-sm font-medium'>등록된 키워드</span>
            <Button
              type='button'
              variant='outline'
              size='sm'
              disabled={
                data === undefined || isFetching || isError || isPending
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
              className='border-border bg-muted/30 flex max-h-48 flex-wrap content-start gap-2 overflow-y-auto rounded-md border p-3'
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
            <p className='text-muted-foreground border-border rounded-md border p-3 text-sm'>
              등록된 키워드가 없습니다.
            </p>
          )}
          <div className='flex flex-col gap-2 pt-2'>
            <Label htmlFor={inputId}>추가할 키워드</Label>
            <div className='flex items-center gap-2'>
              <Input
                id={inputId}
                value={keyword}
                placeholder='예: 출첵'
                disabled={isPending}
                aria-invalid={Boolean(error)}
                aria-describedby={describedBy}
                onChange={(event) => {
                  setKeyword(event.target.value);
                  if (error) reset();
                }}
              />
              <Button type='submit' disabled={!keyword.trim() || isPending}>
                {isPending ? '추가 중' : '추가'}
              </Button>
            </div>
          </div>
        </>
      ) : (
        <>
          <Label htmlFor={inputId}>전체 키워드</Label>
          <Textarea
            id={inputId}
            value={draft}
            rows={4}
            disabled={isPending}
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
        여러 키워드는 |로 구분하고, 공백이나 기호가 포함된 키워드는 [ ]로
        감싸세요.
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
      {draft !== null && (
        <Dialog.Footer className='pt-2'>
          <Button
            type='button'
            variant='outline'
            disabled={isPending}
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
            disabled={isPending || draft === data}
          >
            {isPending ? '저장 중' : clearsList ? '전체 삭제' : '저장'}
          </Button>
        </Dialog.Footer>
      )}
    </form>
  );
}
