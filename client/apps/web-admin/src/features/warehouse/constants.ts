export const PAGE_SIZE = 10;

export const WAREHOUSE_STATUS = {
  DISABLED: 0,
  ENABLED: 1,
} as const;

export const WAREHOUSE_CODE_PATTERN = /^[A-Za-z0-9_-]+$/;

export function isWarehouseCodeValid(code: string): boolean {
  return WAREHOUSE_CODE_PATTERN.test(code.trim());
}
