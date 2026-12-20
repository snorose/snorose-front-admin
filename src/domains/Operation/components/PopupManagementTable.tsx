import { Eye, MoreHorizontalIcon, Pencil, Trash2 } from 'lucide-react';

import { PeriodRange } from '@/shared/components';
import { Badge, Button, DropdownMenu, Table } from '@/shared/components/ui';
import { formatDateTimeToMinutes } from '@/shared/utils';

import type { PopupSummary } from '@/domains/Operation/types';

type PopupManagementTableProps = {
  popups: PopupSummary[];
  getStatusLabel: (popup: PopupSummary) => string;
  getStatusClassName: (popup: PopupSummary) => string;
  onDetail: (popup: PopupSummary) => void;
  onUpdate: (popup: PopupSummary) => void;
  onDelete: (id: number) => void;
  disabled?: boolean;
};

export function PopupManagementTable({
  popups,
  getStatusLabel,
  getStatusClassName,
  onDetail,
  onUpdate,
  onDelete,
  disabled = false,
}: PopupManagementTableProps) {
  return (
    <div className='overflow-x-auto rounded-lg border'>
      <Table className='text-[13px]'>
        <Table.Header>
          <Table.Row>
            <Table.Head className='text-center'>노출 순번</Table.Head>
            <Table.Head className='text-center'>상태</Table.Head>
            <Table.Head className='text-center'>팝업 제목</Table.Head>
            <Table.Head className='text-center'>게시 기간</Table.Head>
            <Table.Head className='text-center'>생성 일시</Table.Head>
            <Table.Head className='text-center'>수정 일시</Table.Head>
            <Table.Head className='text-center'>관리</Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {popups.length > 0 ? (
            popups.map((popup) => (
              <Table.Row key={popup.id}>
                <Table.Cell className='text-center'>
                  {popup.displayOrder}
                </Table.Cell>
                <Table.Cell className='text-center'>
                  <Badge
                    variant='outline'
                    className={getStatusClassName(popup)}
                  >
                    {getStatusLabel(popup)}
                  </Badge>
                </Table.Cell>
                <Table.Cell className='w-[280px] max-w-[280px]'>
                  <Button
                    type='button'
                    variant='ghost'
                    size='sm'
                    className='h-auto w-full max-w-full min-w-0 justify-start overflow-hidden px-0 py-0 text-left text-[13px] font-medium hover:bg-transparent hover:underline'
                    disabled={disabled}
                    onClick={() => onDetail(popup)}
                    aria-haspopup='dialog'
                    title={popup.title || '제목 없는 팝업'}
                  >
                    <span className='block w-full min-w-0 truncate'>
                      {popup.title || '제목 없는 팝업'}
                    </span>
                  </Button>
                </Table.Cell>
                <Table.Cell className='text-center font-medium'>
                  <PeriodRange start={popup.startDate} end={popup.endDate} />
                </Table.Cell>
                <Table.Cell variant='date-time'>
                  {formatDateTimeToMinutes(popup.createdAt)}
                </Table.Cell>
                <Table.Cell variant='date-time'>
                  {formatDateTimeToMinutes(popup.updatedAt)}
                </Table.Cell>
                <Table.Cell className='text-center'>
                  <DropdownMenu>
                    <DropdownMenu.Trigger asChild>
                      <Button
                        type='button'
                        variant='ghost'
                        size='icon-sm'
                        disabled={disabled}
                        aria-label={`${popup.title || '제목 없는 팝업'} 팝업 메뉴 열기`}
                      >
                        <MoreHorizontalIcon aria-hidden='true' />
                      </Button>
                    </DropdownMenu.Trigger>
                    <DropdownMenu.Content align='end'>
                      <DropdownMenu.Item onClick={() => onDetail(popup)}>
                        <Eye aria-hidden='true' />
                        상세 조회
                      </DropdownMenu.Item>
                      <DropdownMenu.Item onClick={() => onUpdate(popup)}>
                        <Pencil aria-hidden='true' />
                        수정
                      </DropdownMenu.Item>
                      <DropdownMenu.Separator />
                      <DropdownMenu.Item
                        variant='destructive'
                        onClick={() => onDelete(popup.id)}
                      >
                        <Trash2 aria-hidden='true' />
                        삭제
                      </DropdownMenu.Item>
                    </DropdownMenu.Content>
                  </DropdownMenu>
                </Table.Cell>
              </Table.Row>
            ))
          ) : (
            <Table.Row>
              <Table.Cell colSpan={7} className='h-40 text-center'>
                <p className='text-sm text-gray-500'>
                  등록된 팝업창이 없습니다.
                </p>
              </Table.Cell>
            </Table.Row>
          )}
        </Table.Body>
      </Table>
    </div>
  );
}
