import { requireAuth } from '@mb/app-shell';
import { createFileRoute } from '@tanstack/react-router';
import { WarehouseListPage } from '../../../features/warehouse/pages/warehouse-list-page';

export const Route = createFileRoute('/_authed/warehouses/')({
  beforeLoad: requireAuth({ permission: 'warehouse:warehouse:list' }),
  component: WarehouseListPage,
});
