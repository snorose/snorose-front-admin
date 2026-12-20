import { useEffect } from 'react';

import {
  BulkActionBar,
  PaginationBar,
  SectionTitleWithCount,
  StatusChangeModal,
  TableStateRow,
} from '@/shared/components';
import { Table } from '@/shared/components/ui';
import { useStableTotalPage } from '@/shared/hooks';
import { clampOneBasedPage } from '@/shared/utils';

import { useCommentTableState } from '../hooks/useCommentTableState';
import type { CommentSearchParams } from '../types';
import CommentTableRow from './CommentTableRow';

interface CommentTableProps {
  titleId?: string;
  searchParams?: CommentSearchParams;
  refreshKey?: number;
  currentPage: number;
  onPageChange: (page: number) => void;
}

export default function CommentTable({
  titleId,
  searchParams = {},
  refreshKey,
  currentPage,
  onPageChange,
}: CommentTableProps) {
  const {
    comments,
    isLoading,
    isFetching,
    error,
    selectedIds,
    setSelectedIds,
    isAllSelected,
    selectAllRef,
    handleSelectAll,
    handleSingleVisibility,
    handleFilterByPostId,
    handleFilterByParentId,
    handleBulkDelete,
    handleConfirmBulkDelete,
    isDeleteModalOpen,
    setIsDeleteModalOpen,
    handleBulkVisibility,
    handleBulkRestore,
    handleConfirmBulkRestore,
    isRestoreModalOpen,
    setIsRestoreModalOpen,
    isRestorePending,
    isDeletePending,
    isVisibilityPending,
    totalPage,
    totalCount,
  } = useCommentTableState({
    searchParams,
    refreshKey,
    currentPage,
    onPageChange,
  });
  const paginationTotalPage = useStableTotalPage(totalPage, currentPage);

  useEffect(() => {
    if (isLoading || totalPage === undefined) return;

    const validPage = clampOneBasedPage(currentPage, totalPage);
    if (validPage !== currentPage) onPageChange(validPage);
  }, [currentPage, isLoading, onPageChange, totalPage]);

  const isEmpty = !isLoading && comments.length === 0;

  return (
    <div className='flex min-w-0 flex-col gap-1'>
      <SectionTitleWithCount
        title='댓글 목록'
        titleId={titleId}
        totalCount={totalCount}
        status={isLoading || isFetching ? 'loading' : error ? 'error' : 'ready'}
      />
      <BulkActionBar
        selectedCount={selectedIds.length}
        isVisibilityPending={isVisibilityPending}
        isDeletePending={isDeletePending}
        onBulkVisibility={handleBulkVisibility}
        isRestoreDisabled={isRestorePending}
        onBulkRestore={handleBulkRestore}
        onBulkDelete={handleBulkDelete}
        label='댓글'
      />

      <div className='overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm'>
        <div className='@container w-full overflow-x-auto'>
          <Table className='w-full min-w-[1550px] table-fixed text-[13px]'>
            <Table.Header className='h-[42px] border-b border-gray-200'>
              <Table.Row>
                <Table.Head
                  style={{ width: '40px' }}
                  className='px-3 text-center'
                >
                  <label className='inline-flex cursor-pointer p-2'>
                    <input
                      type='checkbox'
                      ref={selectAllRef}
                      checked={isAllSelected}
                      onChange={handleSelectAll}
                      className='cursor-pointer rounded border-gray-300'
                    />
                  </label>
                </Table.Head>
                <Table.Head
                  style={{ width: '80px' }}
                  className='px-3 text-center'
                >
                  댓글 ID
                </Table.Head>
                <Table.Head
                  style={{ width: '85px' }}
                  className='px-3 text-center'
                >
                  게시글 ID
                </Table.Head>
                <Table.Head
                  style={{ width: '95px' }}
                  className='px-3 text-center'
                >
                  상위 댓글 ID
                </Table.Head>
                <Table.Head style={{ width: '400px' }} className='px-3'>
                  제목/내용
                </Table.Head>
                <Table.Head style={{ width: '120px' }} className='px-3'>
                  작성자(닉네임)
                </Table.Head>
                <Table.Head
                  style={{ width: '150px' }}
                  className='px-3 text-center'
                >
                  게시판
                </Table.Head>
                <Table.Head
                  style={{ width: '100px' }}
                  className='px-3 text-center'
                >
                  상태
                </Table.Head>
                <Table.Head
                  style={{ width: '180px' }}
                  className='px-3 text-center'
                >
                  작성 일시
                </Table.Head>
                <Table.Head
                  style={{ width: '90px' }}
                  className='px-3 text-center'
                >
                  카테고리
                </Table.Head>
                <Table.Head
                  style={{ width: '120px' }}
                  className='px-3 text-center'
                >
                  통계
                </Table.Head>
                <Table.Head
                  style={{ width: '90px' }}
                  className='px-3 text-center'
                >
                  의심 키워드
                </Table.Head>
              </Table.Row>
            </Table.Header>

            <Table.Body>
              {isLoading ? (
                <TableStateRow
                  state='loading'
                  alignToViewport
                  colSpan={12}
                  message='댓글 데이터를 불러오는 중입니다.'
                />
              ) : isEmpty ? (
                <TableStateRow
                  state='empty'
                  colSpan={12}
                  message='등록된 댓글이 없거나 검색 결과가 존재하지 않습니다.'
                />
              ) : (
                comments.map((comment) => (
                  <CommentTableRow
                    key={comment.commentId}
                    comment={comment}
                    isSelected={selectedIds.includes(comment.commentId)}
                    onSelectToggle={(id) => {
                      setSelectedIds((prev) =>
                        prev.includes(id)
                          ? prev.filter((item) => item !== id)
                          : [...prev, id]
                      );
                    }}
                    onSingleVisibilityToggle={handleSingleVisibility}
                    onFilterByPostId={handleFilterByPostId}
                    onFilterByParentId={handleFilterByParentId}
                  />
                ))
              )}
            </Table.Body>
          </Table>
        </div>
      </div>

      <PaginationBar
        currentPage={currentPage}
        onPageChange={onPageChange}
        totalPage={paginationTotalPage}
      />

      {isRestoreModalOpen && (
        <StatusChangeModal
          target='COMMENT'
          modalType='RESTORE'
          isPending={isRestorePending}
          onClose={() => setIsRestoreModalOpen(false)}
          onConfirmAction={handleConfirmBulkRestore}
        />
      )}

      {isDeleteModalOpen && (
        <StatusChangeModal
          target='COMMENT'
          modalType='DELETE'
          onClose={() => setIsDeleteModalOpen(false)}
          onConfirmAction={handleConfirmBulkDelete}
        />
      )}
    </div>
  );
}
