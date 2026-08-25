import { requireAuth } from '@mb/app-shell';
import { createFileRoute } from '@tanstack/react-router';
import { WarehouseFormPage } from '../../../../features/warehouse/pages/warehouse-form-page';

export const Route = createFileRoute('/_authed/warehouses/$id/edit')({
  beforeLoad: requireAuth({ permission: 'warehouse:warehouse:update' }),
  component: WarehouseEditPage,
});

function WarehouseEditPage() {
  return <WarehouseFormPage mode="edit" />;
}
