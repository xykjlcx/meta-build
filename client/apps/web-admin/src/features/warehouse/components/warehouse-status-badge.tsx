import { Badge } from '@mb/ui-primitives';
import { useTranslation } from 'react-i18next';
import { WAREHOUSE_STATUS } from '../constants';

export function WarehouseStatusBadge({ status }: { status?: number | null }) {
  const { t } = useTranslation('warehouse');
  if (status === WAREHOUSE_STATUS.DISABLED) {
    return <Badge variant="outline">{t('status.disabled')}</Badge>;
  }
  return <Badge variant="default">{t('status.enabled')}</Badge>;
}
