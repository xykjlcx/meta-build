import {
  getGetWarehouseByIdQueryKey,
  getGetWarehouseQueryKey,
  useGetWarehouseById,
  usePostWarehouse,
  usePutWarehouseById,
} from '@mb/api-sdk';
import { PageHeader } from '@mb/ui-patterns';
import { Button, Card, CardContent } from '@mb/ui-primitives';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  EMPTY_WAREHOUSE_FORM,
  WarehouseForm,
  type WarehouseFormValues,
} from '../components/warehouse-form';

interface WarehouseFormPageProps {
  mode: 'create' | 'edit';
}

export function WarehouseFormPage({ mode }: WarehouseFormPageProps) {
  const { t } = useTranslation('warehouse');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const params = useParams({ strict: false }) as { id?: string };
  const warehouseId = mode === 'edit' && params.id ? Number(params.id) : null;

  const detailQuery = useGetWarehouseById(warehouseId ?? 0, {
    query: {
      enabled: mode === 'edit' && Number.isFinite(warehouseId),
      queryKey: warehouseId ? getGetWarehouseByIdQueryKey(warehouseId) : ['warehouse-disabled'],
    },
  });
  const createMutation = usePostWarehouse();
  const updateMutation = usePutWarehouseById();

  const goBack = () => {
    if (mode === 'edit' && warehouseId) {
      navigate({ to: '/warehouses/$id', params: { id: String(warehouseId) } });
      return;
    }
    navigate({ to: '/warehouses' });
  };

  const handleSubmit = async (values: WarehouseFormValues) => {
    try {
      if (mode === 'edit') {
        if (warehouseId == null || detailQuery.data?.version == null) {
          toast.error(t('message.actionFailed'));
          return;
        }
        await updateMutation.mutateAsync({
          id: warehouseId,
          data: {
            code: values.code,
            name: values.name,
            address: values.address || undefined,
            contactName: values.contactName || undefined,
            contactPhone: values.contactPhone || undefined,
            remark: values.remark || undefined,
            status: Number(values.status),
            version: detailQuery.data.version,
          },
        });
        toast.success(t('message.updated'));
        await queryClient.invalidateQueries({ queryKey: getGetWarehouseQueryKey() });
        await queryClient.invalidateQueries({ queryKey: getGetWarehouseByIdQueryKey(warehouseId) });
        navigate({ to: '/warehouses/$id', params: { id: String(warehouseId) } });
        return;
      }

      const created = await createMutation.mutateAsync({
        data: {
          code: values.code,
          name: values.name,
          address: values.address || undefined,
          contactName: values.contactName || undefined,
          contactPhone: values.contactPhone || undefined,
          remark: values.remark || undefined,
        },
      });
      toast.success(t('message.created'));
      await queryClient.invalidateQueries({ queryKey: getGetWarehouseQueryKey() });
      if (created.id != null) {
        navigate({ to: '/warehouses/$id', params: { id: String(created.id) } });
      } else {
        navigate({ to: '/warehouses' });
      }
    } catch {
      toast.error(t('message.actionFailed'));
    }
  };

  if (mode === 'edit' && detailQuery.isLoading) {
    return <div className="p-6">{t('common:loading', { defaultValue: '加载中...' })}</div>;
  }

  if (mode === 'edit' && (detailQuery.isError || !detailQuery.data)) {
    return (
      <div className="space-y-4 p-6">
        <p className="text-sm text-muted-foreground">{t('detail.notFound')}</p>
        <Button variant="outline" onClick={() => navigate({ to: '/warehouses' })}>
          {t('action.back')}
        </Button>
      </div>
    );
  }

  const initialValues: WarehouseFormValues =
    mode === 'edit' && detailQuery.data
      ? {
          code: detailQuery.data.code ?? '',
          name: detailQuery.data.name ?? '',
          address: detailQuery.data.address ?? '',
          contactName: detailQuery.data.contactName ?? '',
          contactPhone: detailQuery.data.contactPhone ?? '',
          remark: detailQuery.data.remark ?? '',
          status: String(detailQuery.data.status ?? 1),
        }
      : EMPTY_WAREHOUSE_FORM;

  return (
    <div className="space-y-6">
      <PageHeader
        title={mode === 'edit' ? t('form.editTitle') : t('form.createTitle')}
        description={mode === 'edit' ? t('form.editDesc') : t('form.createDesc')}
        actions={
          <Button variant="outline" onClick={goBack}>
            <ArrowLeft className="size-4" />
            {t('action.back')}
          </Button>
        }
      />
      <div className="px-6 pb-8">
        <Card>
          <CardContent className="p-6">
            <WarehouseForm
              key={mode === 'edit' ? `edit-${detailQuery.data?.id}` : 'create'}
              initialValues={initialValues}
              submitting={createMutation.isPending || updateMutation.isPending}
              showStatus={mode === 'edit'}
              onSubmit={(values) => void handleSubmit(values)}
              onCancel={goBack}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
