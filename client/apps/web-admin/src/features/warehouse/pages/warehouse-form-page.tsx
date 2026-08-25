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

function optionalText(value: string): string | undefined {
  return value || undefined;
}

function toCmdFields(values: WarehouseFormValues) {
  return {
    code: values.code,
    name: values.name,
    address: optionalText(values.address),
    contactName: optionalText(values.contactName),
    contactPhone: optionalText(values.contactPhone),
    remark: optionalText(values.remark),
  };
}

function toInitialValues(detail: {
  code?: string;
  name?: string;
  address?: string;
  contactName?: string;
  contactPhone?: string;
  remark?: string;
  status?: number;
}): WarehouseFormValues {
  return {
    code: detail.code ?? '',
    name: detail.name ?? '',
    address: detail.address ?? '',
    contactName: detail.contactName ?? '',
    contactPhone: detail.contactPhone ?? '',
    remark: detail.remark ?? '',
    status: String(detail.status ?? 1),
  };
}

export function WarehouseFormPage({ mode }: WarehouseFormPageProps) {
  const { t } = useTranslation('warehouse');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const params = useParams({ strict: false }) as { id?: string };
  const warehouseId = mode === 'edit' && params.id ? Number(params.id) : null;
  const isEdit = mode === 'edit';

  const detailQuery = useGetWarehouseById(warehouseId ?? 0, {
    query: {
      enabled: isEdit && Number.isFinite(warehouseId),
      queryKey: warehouseId ? getGetWarehouseByIdQueryKey(warehouseId) : ['warehouse-disabled'],
    },
  });
  const createMutation = usePostWarehouse();
  const updateMutation = usePutWarehouseById();

  const goBack = () => {
    if (isEdit && warehouseId) {
      navigate({ to: '/warehouses/$id', params: { id: String(warehouseId) } });
      return;
    }
    navigate({ to: '/warehouses' });
  };

  const handleSubmit = async (values: WarehouseFormValues) => {
    try {
      const fields = toCmdFields(values);
      if (isEdit) {
        if (warehouseId == null || detailQuery.data?.version == null) {
          toast.error(t('message.actionFailed'));
          return;
        }
        await updateMutation.mutateAsync({
          id: warehouseId,
          data: { ...fields, status: Number(values.status), version: detailQuery.data.version },
        });
        toast.success(t('message.updated'));
        await queryClient.invalidateQueries({ queryKey: getGetWarehouseQueryKey() });
        await queryClient.invalidateQueries({ queryKey: getGetWarehouseByIdQueryKey(warehouseId) });
        navigate({ to: '/warehouses/$id', params: { id: String(warehouseId) } });
        return;
      }

      const created = await createMutation.mutateAsync({ data: fields });
      toast.success(t('message.created'));
      await queryClient.invalidateQueries({ queryKey: getGetWarehouseQueryKey() });
      navigate(
        created.id != null
          ? { to: '/warehouses/$id', params: { id: String(created.id) } }
          : { to: '/warehouses' },
      );
    } catch {
      toast.error(t('message.actionFailed'));
    }
  };

  if (isEdit && detailQuery.isLoading) {
    return <div className="p-6">{t('common:loading', { defaultValue: '加载中...' })}</div>;
  }

  if (isEdit && (detailQuery.isError || !detailQuery.data)) {
    return (
      <div className="space-y-4 p-6">
        <p className="text-sm text-muted-foreground">{t('detail.notFound')}</p>
        <Button variant="outline" onClick={() => navigate({ to: '/warehouses' })}>
          {t('action.back')}
        </Button>
      </div>
    );
  }

  const initialValues = detailQuery.data ? toInitialValues(detailQuery.data) : EMPTY_WAREHOUSE_FORM;

  return (
    <div className="space-y-6">
      <PageHeader
        title={isEdit ? t('form.editTitle') : t('form.createTitle')}
        description={isEdit ? t('form.editDesc') : t('form.createDesc')}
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
              key={isEdit ? `edit-${detailQuery.data?.id}` : 'create'}
              initialValues={initialValues}
              submitting={createMutation.isPending || updateMutation.isPending}
              showStatus={isEdit}
              onSubmit={(values) => void handleSubmit(values)}
              onCancel={goBack}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
