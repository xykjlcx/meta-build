import {
  getGetWarehouseByIdQueryKey,
  getGetWarehouseQueryKey,
  useDeleteWarehouseById,
  useGetWarehouseById,
} from '@mb/api-sdk';
import { useCurrentUser } from '@mb/app-shell';
import { PageHeader } from '@mb/ui-patterns';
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
  Card,
  CardContent,
} from '@mb/ui-primitives';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from '@tanstack/react-router';
import { ArrowLeft, FilePenLine, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { WarehouseStatusBadge } from '../components/warehouse-status-badge';

function formatDateTime(value?: string): string {
  if (!value) {
    return '-';
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '-' : d.toLocaleString();
}

export function WarehouseDetailPage() {
  const { t } = useTranslation('warehouse');
  const currentUser = useCurrentUser();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { id } = useParams({ from: '/_authed/warehouses/$id/' });
  const warehouseId = Number(id);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const detailQuery = useGetWarehouseById(warehouseId, {
    query: {
      enabled: Number.isFinite(warehouseId),
      queryKey: getGetWarehouseByIdQueryKey(warehouseId),
    },
  });
  const deleteMutation = useDeleteWarehouseById();
  const warehouse = detailQuery.data;

  const submitDelete = async () => {
    try {
      await deleteMutation.mutateAsync({ id: warehouseId });
      toast.success(t('message.deleted'));
      await queryClient.invalidateQueries({ queryKey: getGetWarehouseQueryKey() });
      navigate({ to: '/warehouses' });
    } catch {
      toast.error(t('message.actionFailed'));
    }
  };

  if (detailQuery.isLoading) {
    return <div className="p-6">{t('common:loading', { defaultValue: '加载中...' })}</div>;
  }

  if (detailQuery.isError || !warehouse) {
    return (
      <div className="space-y-4 p-6">
        <p className="text-sm text-muted-foreground">{t('detail.notFound')}</p>
        <Button variant="outline" onClick={() => navigate({ to: '/warehouses' })}>
          {t('action.back')}
        </Button>
      </div>
    );
  }

  const fields: Array<{ label: string; value: string }> = [
    { label: t('field.code'), value: warehouse.code ?? '-' },
    { label: t('field.name'), value: warehouse.name ?? '-' },
    { label: t('field.address'), value: warehouse.address ?? '-' },
    { label: t('field.contactName'), value: warehouse.contactName ?? '-' },
    { label: t('field.contactPhone'), value: warehouse.contactPhone ?? '-' },
    { label: t('field.remark'), value: warehouse.remark ?? '-' },
    { label: t('field.createdBy'), value: warehouse.createdByName ?? '-' },
    { label: t('field.createdAt'), value: formatDateTime(warehouse.createdAt) },
    { label: t('field.updatedAt'), value: formatDateTime(warehouse.updatedAt) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={warehouse.name ?? t('detail.title')}
        description={warehouse.code}
        meta={<WarehouseStatusBadge status={warehouse.status} />}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => navigate({ to: '/warehouses' })}>
              <ArrowLeft className="size-4" />
              {t('action.back')}
            </Button>
            {currentUser.hasPermission('warehouse:warehouse:update') && (
              <Button
                variant="outline"
                data-testid="warehouse-edit-button"
                onClick={() =>
                  navigate({ to: '/warehouses/$id/edit', params: { id: String(warehouseId) } })
                }
              >
                <FilePenLine className="size-4" />
                {t('action.edit')}
              </Button>
            )}
            {currentUser.hasPermission('warehouse:warehouse:delete') && (
              <Button variant="destructive" onClick={() => setConfirmDelete(true)}>
                <Trash2 className="size-4" />
                {t('action.delete')}
              </Button>
            )}
          </div>
        }
      />

      <div className="px-6 pb-8">
        <Card>
          <CardContent className="grid gap-4 p-6 md:grid-cols-2">
            {fields.map((field) => (
              <div key={field.label} className="space-y-1">
                <div className="text-sm text-muted-foreground">{field.label}</div>
                <div className="text-sm font-medium text-foreground">{field.value}</div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('action.delete')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('confirm.delete', { name: warehouse.name ?? '' })}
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
