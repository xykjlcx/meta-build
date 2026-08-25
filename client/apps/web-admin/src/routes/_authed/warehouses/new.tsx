import { requireAuth } from '@mb/app-shell';
import { createFileRoute } from '@tanstack/react-router';
import { WarehouseFormPage } from '../../../features/warehouse/pages/warehouse-form-page';

export const Route = createFileRoute('/_authed/warehouses/new')({
  beforeLoad: requireAuth({ permission: 'warehouse:warehouse:create' }),
  component: WarehouseCreatePage,
});

function WarehouseCreatePage() {
  return <WarehouseFormPage mode="create" />;
}
