import { type Page, expect, test } from '@playwright/test';

async function login(page: Page) {
  await page.goto('/auth/login');
  await page.getByPlaceholder('手机号 / 邮箱 / 工号').fill('admin');
  await page.getByPlaceholder('请输入登录密码').fill('admin123');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.waitForURL('**/dashboard');
}

test.describe('Warehouse Module E2E', () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test('列表-新建-详情-编辑闭环', async ({ page }) => {
    await page.goto('/warehouses');
    await expect(page.getByRole('heading', { name: '仓库管理' })).toBeVisible();
    await expect(page.getByText('华东仓')).toBeVisible();

    await page.getByTestId('warehouse-create-button').click();
    await page.waitForURL('**/warehouses/new');
    await page.getByTestId('warehouse-code-input').fill('WH-E2E');
    await page.getByTestId('warehouse-name-input').fill('E2E 测试仓');
    await page.getByTestId('warehouse-address-input').fill('杭州市余杭区');
    await page.getByTestId('warehouse-save-button').click();
    await expect(page.getByRole('heading', { name: 'E2E 测试仓' })).toBeVisible();
    await expect(page.getByText('WH-E2E', { exact: true }).first()).toBeVisible();

    await page.getByTestId('warehouse-edit-button').click();
    await page.waitForURL(/\/warehouses\/[^/]+\/edit$/);
    await expect(page.getByTestId('warehouse-name-input')).toBeVisible();
    await page.getByTestId('warehouse-name-input').fill('E2E 测试仓（已改）');
    await page.getByTestId('warehouse-save-button').click();
    await expect(page.getByRole('heading', { name: 'E2E 测试仓（已改）' })).toBeVisible();

    await page.getByRole('button', { name: '返回列表' }).click();
    await expect(page.getByRole('heading', { name: '仓库管理' })).toBeVisible();
    await expect(page.getByText('E2E 测试仓（已改）')).toBeVisible();
  });
});
