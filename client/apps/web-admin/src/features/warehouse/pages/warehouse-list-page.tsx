import {
  type WarehouseVo,
  getGetWarehouseQueryKey,
  useDeleteWarehouseById,
  useGetWarehouse,
} from '@mb/api-sdk';
import { useCurrentUser } from '@mb/app-shell';
import { NxTable, PageHeader } from '@mb/ui-patterns';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mb/ui-primitives';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { MoreHorizontal, Plus, Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { WarehouseStatusBadge } from '../components/warehouse-status-badge';
import { PAGE_SIZE } from '../constants';

function useDebounced<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

function formatDateTime(value?: string): string {
  if (!value) {
    return '-';
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '-' : d.toLocaleString();
}

export function WarehouseListPage() {
  const { t } = useTranslation('warehouse');
  const currentUser = useCurrentUser();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [deleting, setDeleting] = useState<WarehouseVo | null>(null);
  const debouncedKeyword = useDebounced(keyword, 300);

  const listQuery = useGetWarehouse({
    page,
    size: PAGE_SIZE,
    keyword: debouncedKeyword || undefined,
    status: statusFilter === 'ALL' ? undefined : Number(statusFilter),
  });
  const deleteMutation = useDeleteWarehouseById();

  const invalidate = useCallback(
    () => queryClient.invalidateQueries({ queryKey: getGetWarehouseQueryKey() }),
    [queryClient],
  );

  const handleReset = () => {
    setKeyword('');
    setStatusFilter('ALL');
    setPage(1);
  };

  const submitDelete = async () => {
    if (deleting?.id == null) {
      return;
    }
    try {
      await deleteMutation.mutateAsync({ id: deleting.id });
      toast.success(t('message.deleted'));
      await invalidate();
      setDeleting(null);
    } catch {
      toast.error(t('message.actionFailed'));
    }
  };

  const columns = useMemo<ColumnDef<WarehouseVo>[]>(
    () => [
      { accessorKey: 'code', header: t('field.code') },
      { accessorKey: 'name', header: t('field.name') },
      {
        accessorKey: 'address',
        header: t('field.address'),
        cell: ({ row }) => row.original.address ?? '-',
      },
      {
        accessorKey: 'status',
        header: t('field.status'),
        cell: ({ row }) => <WarehouseStatusBadge status={row.original.status} />,
      },
      {
        accessorKey: 'contactName',
        header: t('field.contactName'),
        cell: ({ row }) => row.original.contactName ?? '-',
      },
      {
        accessorKey: 'updatedAt',
        header: t('field.updatedAt'),
        cell: ({ row }) => formatDateTime(row.original.updatedAt),
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => {
          const warehouse = row.original;
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={t('action.more')}>
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {currentUser.hasPermission('warehouse:warehouse:detail') &&
                  warehouse.id != null && (
                    <DropdownMenuItem
                      onSelect={() =>
                        navigate({ to: '/warehouses/$id', params: { id: String(warehouse.id) } })
                      }
                    >
                      {t('action.view')}
                    </DropdownMenuItem>
                  )}
                {currentUser.hasPermission('warehouse:warehouse:update') &&
                  warehouse.id != null && (
                    <DropdownMenuItem
                      onSelect={() =>
                        navigate({
                          to: '/warehouses/$id/edit',
                          params: { id: String(warehouse.id) },
                        })
                      }
                    >
                      {t('action.edit')}
                    </DropdownMenuItem>
                  )}
                {currentUser.hasPermission('warehouse:warehouse:delete') && (
                  <DropdownMenuItem onSelect={() => setDeleting(warehouse)}>
                    {t('action.delete')}
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
      },
    ],
    [currentUser, navigate, t],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('description')}
        actions={
          currentUser.hasPermission('warehouse:warehouse:create') ? (
            <Button
              data-testid="warehouse-create-button"
              onClick={() => navigate({ to: '/warehouses/new' })}
            >
              <Plus className="size-4" />
              {t('action.create')}
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-wrap items-center gap-2 px-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            data-testid="warehouse-search-input"
            placeholder={t('filter.searchPlaceholder')}
            className="w-64 pl-9"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Select
          value={statusFilter}
          onValueChange={(value) => {
            setStatusFilter(value);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-36" data-testid="warehouse-status-filter">
            <SelectValue placeholder={t('filter.allStatus')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t('filter.allStatus')}</SelectItem>
            <SelectItem value="1">{t('status.enabled')}</SelectItem>
            <SelectItem value="0">{t('status.disabled')}</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="link" size="sm" onClick={handleReset}>
          {t('action.reset')}
        </Button>
      </div>

      <div className="px-6">
        <NxTable
          data={listQuery.data?.content ?? []}
          columns={columns}
          loading={listQuery.isLoading}
          emptyText={listQuery.isError ? t('detail.loadFailed') : t('empty')}
          getRowId={(row) => String(row.id)}
          onRowClick={(row) => {
            if (row.id != null && currentUser.hasPermission('warehouse:warehouse:detail')) {
              navigate({ to: '/warehouses/$id', params: { id: String(row.id) } });
            }
          }}
          pagination={{
            page: listQuery.data?.page ?? page,
            size: listQuery.data?.size ?? PAGE_SIZE,
            totalElements: listQuery.data?.totalElements ?? 0,
            totalPages: listQuery.data?.totalPages ?? 0,
          }}
          paginationInfoTemplate={t('pagination.info', {
            total: '{total}',
            page: '{page}',
            pages: '{pages}',
          })}
          previousLabel={t('pagination.prev')}
          nextLabel={t('pagination.next')}
          onPaginationChange={(next) => {
            if (next.page !== page) {
              setPage(next.page);
            }
          }}
        />
      </div>

      <AlertDialog open={deleting != null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('action.delete')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('confirm.delete', { name: deleting?.name ?? '' })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('action.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void submitDelete()}>
              {t('action.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
