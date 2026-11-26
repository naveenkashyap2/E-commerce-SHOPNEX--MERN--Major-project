import { expect, test } from '@playwright/test';

// Requires a seeded database: `npm run seed` in /server (creates admin@retail.local / Admin@12345 and sample products).
const ADMIN = { id: 'admin@retail.local', password: 'Admin@12345' };
const SELLER = { id: 'seller1@retail.local', password: 'Seller@12345' };

async function login(page, { id, password }) {
  await page.goto('/login');
  await page.getByLabel(/email or username/i).fill(id);
  await page.getByLabel(/^password/i).fill(password);
  await page.getByRole('button', { name: /log ?in|sign in/i }).click();
}

test('storefront lists products and shows the cart', async ({ page }) => {
  await page.goto('/shop');
  await expect(page.getByRole('heading', { name: /all products/i })).toBeVisible();
  await page.getByRole('link', { name: /cart/i }).first().click();
  await expect(page.getByText(/your cart is empty/i)).toBeVisible();
});

test('guests are sent to login for protected pages', async ({ page }) => {
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/login/);
});

test('admin reaches the dashboard', async ({ page }) => {
  await login(page, ADMIN);
  await expect(page).toHaveURL(/\/admin/);
  await expect(page.getByRole('heading', { name: /dashboard/i })).toBeVisible();
});

test('seller cannot open admin pages', async ({ page }) => {
  await login(page, SELLER);
  await expect(page).toHaveURL(/\/seller/);
  await page.goto('/admin/staff');
  await expect(page).not.toHaveURL(/\/admin\/staff/);
});
