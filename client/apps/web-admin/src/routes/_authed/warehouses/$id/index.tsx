import { requireAuth } from '@mb/app-shell';
import { createFileRoute } from '@tanstack/react-router';
import { WarehouseDetailPage } from '../../../../features/warehouse/pages/warehouse-detail-page';

export const Route = createFileRoute('/_authed/warehouses/$id/')({
  beforeLoad: requireAuth({ permission: 'warehouse:warehouse:detail' }),
  component: WarehouseDetailPage,
});
