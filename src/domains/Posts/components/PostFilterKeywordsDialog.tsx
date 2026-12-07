import { useQuery } from '@tanstack/react-query';

import { Button, Dialog } from '@/shared/components/ui';

import { getPostFilterKeywords } from '@/apis';

export default function PostFilterKeywordsDialog() {
  return (
    <Dialog>
      <Dialog.Trigger asChild>
        <Button type='button' variant='link' size='xs' className='h-auto p-0'>
          등록 키워드 보기
        </Button>
      </Dialog.Trigger>
      <Dialog.Content className='flex max-h-[80dvh] flex-col overflow-hidden'>
        <Dialog.Header className='shrink-0'>
          <Dialog.Title>등록된 의심 키워드</Dialog.Title>
          <Dialog.Description>
            게시글 필터링에 사용되는 키워드입니다.
          </Dialog.Description>
        </Dialog.Header>
        <PostFilterKeywords />
      </Dialog.Content>
    </Dialog>
  );
}

function PostFilterKeywords() {
  const { data, isPending, isError, isFetching, refetch } = useQuery({
    queryKey: ['posts', 'filter-keywords'],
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
    <p className='text-muted-foreground min-h-0 overflow-y-auto text-sm wrap-anywhere'>
      {data.length ? data.join(', ') : '등록된 키워드가 없습니다.'}
    </p>
  );
}
