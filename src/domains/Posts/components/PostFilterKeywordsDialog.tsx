import { useId, useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { Button, Dialog, Input, Label } from '@/shared/components/ui';
import { getErrorMessage } from '@/shared/utils';

import { addPostFilterKeyword, getPostFilterKeywords } from '@/apis';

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
        <PostFilterKeywords />
        <PostFilterKeywordForm />
      </Dialog.Content>
    </Dialog>
  );
}

function PostFilterKeywords() {
  const { data, isPending, isError, isFetching, refetch } = useQuery({
    queryKey: POST_FILTER_KEYWORDS_QUERY_KEY,
    queryFn: ({ signal }) => getPostFilterKeywords(signal),
    retry: false,
  });

  if (isPending) {
    return <p role='status'>키워드를 불러오는 중입니다.</p>;
  }

  if (isError) {
    return (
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
    );
  }

  return (
    <p className='text-muted-foreground min-h-0 overflow-y-auto text-sm wrap-anywhere whitespace-pre-wrap'>
      {data || '등록된 키워드가 없습니다.'}
    </p>
  );
}

function PostFilterKeywordForm() {
  const inputId = useId();
  const queryClient = useQueryClient();
  const [keyword, setKeyword] = useState('');
  const { mutate, isPending, error, reset } = useMutation({
    mutationFn: addPostFilterKeyword,
    onSuccess: async (keywords) => {
      await queryClient.cancelQueries({
        queryKey: POST_FILTER_KEYWORDS_QUERY_KEY,
      });
      queryClient.setQueryData(POST_FILTER_KEYWORDS_QUERY_KEY, keywords);
      setKeyword('');
      toast.success('키워드를 추가했습니다.');
    },
  });

  return (
    <form
      className='flex shrink-0 flex-col gap-2'
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (keyword.trim() && !isPending) mutate(keyword);
      }}
    >
      <Label htmlFor={inputId}>추가할 키워드</Label>
      <div className='flex items-center gap-2'>
        <Input
          id={inputId}
          value={keyword}
          disabled={isPending}
          aria-invalid={Boolean(error)}
          aria-describedby={`${inputId}-hint${error ? ` ${inputId}-error` : ''}`}
          onChange={(event) => {
            setKeyword(event.target.value);
            if (error) reset();
          }}
        />
        <Button type='submit' disabled={!keyword.trim() || isPending}>
          {isPending ? '추가 중' : '추가'}
        </Button>
      </div>
      <p id={`${inputId}-hint`} className='text-muted-foreground text-xs'>
        여러 키워드는 |로 구분하세요. 공백이나 기호를 포함한 키워드는 [ ]로
        감싸세요.
      </p>
      {error && (
        <p
          id={`${inputId}-error`}
          role='alert'
          className='text-destructive text-sm'
        >
          {getErrorMessage(error, '키워드를 추가하지 못했습니다.')}
        </p>
      )}
    </form>
  );
}
