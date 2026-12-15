import { RefreshCw } from 'lucide-react';

import { Button } from '@/shared/components/ui';

interface RefreshButtonProps {
  isFetching: boolean;
  onRefresh: () => void;
}

export function RefreshButton({ isFetching, onRefresh }: RefreshButtonProps) {
  return (
    <Button
      type='button'
      variant='outline'
      size='sm'
      disabled={isFetching}
      onClick={onRefresh}
    >
      <RefreshCw aria-hidden='true' />
      새로고침
    </Button>
  );
}
