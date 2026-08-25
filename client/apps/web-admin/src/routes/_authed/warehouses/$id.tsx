import { requireAuth } from '@mb/app-shell';
import { Outlet, createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/_authed/warehouses/$id')({
  beforeLoad: requireAuth(),
  component: WarehouseIdLayout,
});

function WarehouseIdLayout() {
  return <Outlet />;
}
