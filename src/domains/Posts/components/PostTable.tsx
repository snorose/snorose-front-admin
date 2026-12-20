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

import { usePostTableState } from '../hooks/usePostTableState';
import type { PostSearchParams } from '../types';
import PostTableRow from './PostTableRow';

interface PostTableProps {
  titleId?: string;
  searchParams?: PostSearchParams;
  refreshKey?: number;
  currentPage: number;
  onPageChange: (page: number) => void;
}

export default function PostTable({
  titleId,
  searchParams = {},
  refreshKey,
  currentPage,
  onPageChange,
}: PostTableProps) {
  const {
    posts,
    isLoading,
    isFetching,
    error,
    selectedIds,
    setSelectedIds,
    isAllSelected,
    selectAllRef,
    handleSelectAll,
    handleBulkDelete,
    handleConfirmBulkDelete,
    isDeleteModalOpen,
    setIsDeleteModalOpen,
    handleBulkVisibility,
    visibilityModalType,
    setVisibilityModalType,
    handleConfirmBulkVisibility,
    handleBulkRestore,
    handleConfirmBulkRestore,
    isRestoreModalOpen,
    setIsRestoreModalOpen,
    isRestorePending,
    isDeletePending,
    isVisibilityPending,
    totalPage,
    totalCount,
  } = usePostTableState({
    searchParams,
    refreshKey,
    currentPage,
  });
  const paginationTotalPage = useStableTotalPage(totalPage, currentPage);

  useEffect(() => {
    if (isLoading || totalPage === undefined) return;

    const validPage = clampOneBasedPage(currentPage, totalPage);
    if (validPage !== currentPage) onPageChange(validPage);
  }, [currentPage, isLoading, onPageChange, totalPage]);

  const isEmpty = !isLoading && posts.length === 0;

  return (
    <div className='flex min-w-0 flex-col gap-1'>
      <SectionTitleWithCount
        title='게시글 목록'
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
        label='게시글'
      />

      <div className='overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm'>
        <div className='w-full overflow-x-auto'>
          <Table className='w-full min-w-[1380px] table-fixed text-[13px]'>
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
                  게시글 ID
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
                  style={{ width: '140px' }}
                  className='px-3 text-center'
                >
                  상태
                </Table.Head>
                <Table.Head
                  style={{ width: '160px' }}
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
                  style={{ width: '80px' }}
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
                  colSpan={10}
                  message='게시글 데이터를 불러오는 중입니다.'
                />
              ) : isEmpty ? (
                <TableStateRow
                  state='empty'
                  colSpan={10}
                  message='등록된 게시글이 없거나 검색 결과가 존재하지 않습니다.'
                />
              ) : (
                posts.map((post) => (
                  <PostTableRow
                    key={post.postId}
                    post={post}
                    isSelected={selectedIds.includes(post.postId)}
                    onSelectToggle={(id) => {
                      setSelectedIds((prev) =>
                        prev.includes(id)
                          ? prev.filter((item) => item !== id)
                          : [...prev, id]
                      );
                    }}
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
          target='POST'
          modalType='RESTORE'
          isPending={isRestorePending}
          onClose={() => setIsRestoreModalOpen(false)}
          onConfirmAction={handleConfirmBulkRestore}
        />
      )}
      {isDeleteModalOpen && (
        <StatusChangeModal
          target='POST'
          modalType='DELETE'
          isPending={isDeletePending}
          onClose={() => setIsDeleteModalOpen(false)}
          onConfirmAction={handleConfirmBulkDelete}
        />
      )}
      {visibilityModalType !== null && (
        <StatusChangeModal
          target='POST'
          modalType={visibilityModalType}
          onClose={() => setVisibilityModalType(null)}
          onConfirmAction={handleConfirmBulkVisibility}
        />
      )}
    </div>
  );
}
