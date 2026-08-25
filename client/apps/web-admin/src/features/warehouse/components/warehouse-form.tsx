import {
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@mb/ui-primitives';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { WAREHOUSE_STATUS, isWarehouseCodeValid } from '../constants';

export interface WarehouseFormValues {
  code: string;
  name: string;
  address: string;
  contactName: string;
  contactPhone: string;
  remark: string;
  status: string;
}

export const EMPTY_WAREHOUSE_FORM: WarehouseFormValues = {
  code: '',
  name: '',
  address: '',
  contactName: '',
  contactPhone: '',
  remark: '',
  status: String(WAREHOUSE_STATUS.ENABLED),
};

interface WarehouseFormProps {
  initialValues: WarehouseFormValues;
  submitting: boolean;
  showStatus: boolean;
  onSubmit: (values: WarehouseFormValues) => void;
  onCancel: () => void;
}

export function WarehouseForm({
  initialValues,
  submitting,
  showStatus,
  onSubmit,
  onCancel,
}: WarehouseFormProps) {
  const { t } = useTranslation('warehouse');
  const [values, setValues] = useState<WarehouseFormValues>(initialValues);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);

  const update = (patch: Partial<WarehouseFormValues>) => {
    setValues((prev) => ({ ...prev, ...patch }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const code = values.code.trim();
    const name = values.name.trim();
    let valid = true;
    if (!isWarehouseCodeValid(code)) {
      setCodeError(t('validation.code'));
      valid = false;
    } else {
      setCodeError(null);
    }
    if (name.length < 1) {
      setNameError(t('validation.name'));
      valid = false;
    } else {
      setNameError(null);
    }
    if (!valid) {
      return;
    }
    onSubmit({ ...values, code, name });
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit} noValidate>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="warehouse-code">
            {t('field.code')}
            <span className="ml-1 text-destructive">*</span>
          </Label>
          <Input
            id="warehouse-code"
            data-testid="warehouse-code-input"
            value={values.code}
            onChange={(e) => update({ code: e.target.value })}
            autoComplete="off"
          />
          {codeError ? <p className="text-sm text-destructive">{codeError}</p> : null}
        </div>
        <div className="space-y-2">
          <Label htmlFor="warehouse-name">
            {t('field.name')}
            <span className="ml-1 text-destructive">*</span>
          </Label>
          <Input
            id="warehouse-name"
            data-testid="warehouse-name-input"
            value={values.name}
            onChange={(e) => update({ name: e.target.value })}
          />
          {nameError ? <p className="text-sm text-destructive">{nameError}</p> : null}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="warehouse-address">{t('field.address')}</Label>
        <Input
          id="warehouse-address"
          data-testid="warehouse-address-input"
          value={values.address}
          onChange={(e) => update({ address: e.target.value })}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="warehouse-contact-name">{t('field.contactName')}</Label>
          <Input
            id="warehouse-contact-name"
            value={values.contactName}
            onChange={(e) => update({ contactName: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="warehouse-contact-phone">{t('field.contactPhone')}</Label>
          <Input
            id="warehouse-contact-phone"
            value={values.contactPhone}
            onChange={(e) => update({ contactPhone: e.target.value })}
          />
        </div>
      </div>

      {showStatus ? (
        <div className="space-y-2">
          <Label>{t('field.status')}</Label>
          <Select value={values.status} onValueChange={(status) => update({ status })}>
            <SelectTrigger className="w-40" data-testid="warehouse-status-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={String(WAREHOUSE_STATUS.ENABLED)}>
                {t('status.enabled')}
              </SelectItem>
              <SelectItem value={String(WAREHOUSE_STATUS.DISABLED)}>
                {t('status.disabled')}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="warehouse-remark">{t('field.remark')}</Label>
        <Textarea
          id="warehouse-remark"
          value={values.remark}
          onChange={(e) => update({ remark: e.target.value })}
          rows={3}
        />
      </div>

      <div className="flex items-center gap-2">
        <Button type="submit" disabled={submitting} data-testid="warehouse-save-button">
          {t('action.save')}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>
          {t('action.cancel')}
        </Button>
      </div>
    </form>
  );
}
