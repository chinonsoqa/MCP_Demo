// @ts-check
const { test, expect } = require('@playwright/test');

const BASE_URL = 'https://www.saucedemo.com';
const VALID_USER = 'standard_user';
const VALID_PASS = 'secret_sauce';

// Helper: log in
async function login(page, username = VALID_USER, password = VALID_PASS) {
  await page.goto(BASE_URL);
  await page.fill('#user-name', username);
  await page.fill('#password', password);
  await page.click('#login-button');
}

// ─────────────────────────────────────────────
// 1. AUTHENTICATION
// ─────────────────────────────────────────────
test.describe('Authentication', () => {

  test('Login page renders required elements', async ({ page }) => {
    await page.goto(BASE_URL);
    await expect(page.locator('#user-name')).toBeVisible();
    await expect(page.locator('#password')).toBeVisible();
    await expect(page.locator('#login-button')).toBeVisible();
    await page.screenshot({ path: 'tests/screenshots/01-login-page.png', fullPage: true });
  });

  test('Valid login navigates to inventory', async ({ page }) => {
    await login(page);
    await expect(page).toHaveURL(/inventory/);
    await expect(page.locator('.title')).toHaveText('Products');
    await page.screenshot({ path: 'tests/screenshots/02-inventory-after-login.png', fullPage: true });
  });

  test('Locked-out user sees error message', async ({ page }) => {
    await login(page, 'locked_out_user', 'secret_sauce');
    const error = page.locator('[data-test="error"]');
    await expect(error).toBeVisible();
    await expect(error).toContainText('locked out');
    await page.screenshot({ path: 'tests/screenshots/03-locked-out-error.png', fullPage: true });
  });

  test('Wrong password shows error', async ({ page }) => {
    await login(page, 'standard_user', 'wrong_password');
    const error = page.locator('[data-test="error"]');
    await expect(error).toBeVisible();
    await expect(error).toContainText('Username and password do not match');
    await page.screenshot({ path: 'tests/screenshots/04-wrong-password-error.png', fullPage: true });
  });

  test('Empty credentials shows error', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.click('#login-button');
    const error = page.locator('[data-test="error"]');
    await expect(error).toBeVisible();
    await expect(error).toContainText('Username is required');
    await page.screenshot({ path: 'tests/screenshots/05-empty-credentials-error.png', fullPage: true });
  });

  test('Logout returns to login page', async ({ page }) => {
    await login(page);
    await page.click('#react-burger-menu-btn');
    // Wait for the animated sidebar to fully open before clicking
    await page.locator('#logout_sidebar_link').waitFor({ state: 'visible' });
    await page.click('#logout_sidebar_link');
    await expect(page).toHaveURL(BASE_URL + '/');
    await expect(page.locator('#login-button')).toBeVisible();
    await page.screenshot({ path: 'tests/screenshots/06-after-logout.png', fullPage: true });
  });

});

// ─────────────────────────────────────────────
// 2. PRODUCT CATALOG
// ─────────────────────────────────────────────
test.describe('Product Catalog', () => {

  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test('Inventory displays 6 products', async ({ page }) => {
    const items = page.locator('.inventory_item');
    await expect(items).toHaveCount(6);
    await page.screenshot({ path: 'tests/screenshots/07-inventory-items.png', fullPage: true });
  });

  test('Sort by Name (Z to A)', async ({ page }) => {
    await page.selectOption('.product_sort_container', 'za');
    const names = await page.locator('.inventory_item_name').allTextContents();
    const sorted = [...names].sort((a, b) => b.localeCompare(a));
    expect(names).toEqual(sorted);
    await page.screenshot({ path: 'tests/screenshots/08-sort-z-to-a.png', fullPage: true });
  });

  test('Sort by Price (low to high)', async ({ page }) => {
    await page.selectOption('.product_sort_container', 'lohi');
    const prices = await page.locator('.inventory_item_price').allTextContents();
    const parsed = prices.map(p => parseFloat(p.replace('$', '')));
    const sorted = [...parsed].sort((a, b) => a - b);
    expect(parsed).toEqual(sorted);
    await page.screenshot({ path: 'tests/screenshots/09-sort-price-low-high.png', fullPage: true });
  });

  test('Sort by Price (high to low)', async ({ page }) => {
    await page.selectOption('.product_sort_container', 'hilo');
    const prices = await page.locator('.inventory_item_price').allTextContents();
    const parsed = prices.map(p => parseFloat(p.replace('$', '')));
    const sorted = [...parsed].sort((a, b) => b - a);
    expect(parsed).toEqual(sorted);
    await page.screenshot({ path: 'tests/screenshots/10-sort-price-high-low.png', fullPage: true });
  });

  test('Product detail page loads', async ({ page }) => {
    await page.locator('.inventory_item_name').first().click();
    await expect(page).toHaveURL(/inventory-item/);
    await expect(page.locator('.inventory_details_name')).toBeVisible();
    await expect(page.locator('.inventory_details_price')).toBeVisible();
    await page.screenshot({ path: 'tests/screenshots/11-product-detail.png', fullPage: true });
  });

});

// ─────────────────────────────────────────────
// 3. SHOPPING CART
// ─────────────────────────────────────────────
test.describe('Shopping Cart', () => {

  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test('Add item to cart updates badge', async ({ page }) => {
    await page.locator('[data-test="add-to-cart-sauce-labs-backpack"]').click();
    await expect(page.locator('.shopping_cart_badge')).toHaveText('1');
    await page.screenshot({ path: 'tests/screenshots/12-cart-badge-1.png', fullPage: true });
  });

  test('Add multiple items updates badge count', async ({ page }) => {
    await page.locator('[data-test="add-to-cart-sauce-labs-backpack"]').click();
    await page.locator('[data-test="add-to-cart-sauce-labs-bike-light"]').click();
    await expect(page.locator('.shopping_cart_badge')).toHaveText('2');
    await page.screenshot({ path: 'tests/screenshots/13-cart-badge-2.png', fullPage: true });
  });

  test('Remove item from inventory decrements badge', async ({ page }) => {
    await page.locator('[data-test="add-to-cart-sauce-labs-backpack"]').click();
    await page.locator('[data-test="add-to-cart-sauce-labs-bike-light"]').click();
    await page.locator('[data-test="remove-sauce-labs-backpack"]').click();
    await expect(page.locator('.shopping_cart_badge')).toHaveText('1');
    await page.screenshot({ path: 'tests/screenshots/14-cart-badge-after-remove.png', fullPage: true });
  });

  test('Cart page shows added items', async ({ page }) => {
    await page.locator('[data-test="add-to-cart-sauce-labs-backpack"]').click();
    await page.locator('.shopping_cart_link').click();
    await expect(page).toHaveURL(/cart/);
    await expect(page.locator('.cart_item')).toHaveCount(1);
    await expect(page.locator('.inventory_item_name')).toContainText('Sauce Labs Backpack');
    await page.screenshot({ path: 'tests/screenshots/15-cart-page.png', fullPage: true });
  });

  test('Remove item from cart page empties cart', async ({ page }) => {
    await page.locator('[data-test="add-to-cart-sauce-labs-backpack"]').click();
    await page.locator('.shopping_cart_link').click();
    await page.locator('[data-test="remove-sauce-labs-backpack"]').click();
    await expect(page.locator('.cart_item')).toHaveCount(0);
    await expect(page.locator('.shopping_cart_badge')).not.toBeVisible();
    await page.screenshot({ path: 'tests/screenshots/16-empty-cart.png', fullPage: true });
  });

  test('Continue shopping from cart returns to inventory', async ({ page }) => {
    await page.locator('[data-test="add-to-cart-sauce-labs-backpack"]').click();
    await page.locator('.shopping_cart_link').click();
    await page.locator('[data-test="continue-shopping"]').click();
    await expect(page).toHaveURL(/inventory/);
    await page.screenshot({ path: 'tests/screenshots/17-continue-shopping.png', fullPage: true });
  });

});

// ─────────────────────────────────────────────
// 4. CHECKOUT FLOW
// ─────────────────────────────────────────────
test.describe('Checkout Flow', () => {

  test.beforeEach(async ({ page }) => {
    await login(page);
    await page.locator('[data-test="add-to-cart-sauce-labs-backpack"]').click();
    await page.locator('[data-test="add-to-cart-sauce-labs-bike-light"]').click();
    await page.locator('.shopping_cart_link').click();
  });

  test('Checkout step 1 - form validation on empty submit', async ({ page }) => {
    await page.locator('[data-test="checkout"]').click();
    await page.locator('[data-test="continue"]').click();
    const error = page.locator('[data-test="error"]');
    await expect(error).toBeVisible();
    await expect(error).toContainText('First Name is required');
    await page.screenshot({ path: 'tests/screenshots/18-checkout-validation.png', fullPage: true });
  });

  test('Checkout step 1 - fill form and proceed', async ({ page }) => {
    await page.locator('[data-test="checkout"]').click();
    await page.fill('[data-test="firstName"]', 'Jane');
    await page.fill('[data-test="lastName"]', 'Doe');
    await page.fill('[data-test="postalCode"]', '12345');
    await page.locator('[data-test="continue"]').click();
    await expect(page).toHaveURL(/checkout-step-two/);
    await page.screenshot({ path: 'tests/screenshots/19-checkout-step2.png', fullPage: true });
  });

  test('Checkout step 2 - order summary shows items and totals', async ({ page }) => {
    await page.locator('[data-test="checkout"]').click();
    await page.fill('[data-test="firstName"]', 'Jane');
    await page.fill('[data-test="lastName"]', 'Doe');
    await page.fill('[data-test="postalCode"]', '12345');
    await page.locator('[data-test="continue"]').click();
    await expect(page.locator('.cart_item')).toHaveCount(2);
    await expect(page.locator('.summary_subtotal_label')).toBeVisible();
    await expect(page.locator('.summary_tax_label')).toBeVisible();
    await expect(page.locator('.summary_total_label')).toBeVisible();
    await page.screenshot({ path: 'tests/screenshots/20-order-summary.png', fullPage: true });
  });

  test('Complete purchase shows confirmation', async ({ page }) => {
    await page.locator('[data-test="checkout"]').click();
    await page.fill('[data-test="firstName"]', 'Jane');
    await page.fill('[data-test="lastName"]', 'Doe');
    await page.fill('[data-test="postalCode"]', '12345');
    await page.locator('[data-test="continue"]').click();
    await page.locator('[data-test="finish"]').click();
    await expect(page).toHaveURL(/checkout-complete/);
    await expect(page.locator('.complete-header')).toHaveText('Thank you for your order!');
    await expect(page.locator('.complete-text')).toBeVisible();
    await page.screenshot({ path: 'tests/screenshots/21-order-complete.png', fullPage: true });
  });

  test('Back Home from confirmation returns to inventory', async ({ page }) => {
    await page.locator('[data-test="checkout"]').click();
    await page.fill('[data-test="firstName"]', 'Jane');
    await page.fill('[data-test="lastName"]', 'Doe');
    await page.fill('[data-test="postalCode"]', '12345');
    await page.locator('[data-test="continue"]').click();
    await page.locator('[data-test="finish"]').click();
    await page.locator('[data-test="back-to-products"]').click();
    await expect(page).toHaveURL(/inventory/);
    await expect(page.locator('.shopping_cart_badge')).not.toBeVisible();
    await page.screenshot({ path: 'tests/screenshots/22-back-to-products.png', fullPage: true });
  });

  test('Cancel checkout returns to cart', async ({ page }) => {
    await page.locator('[data-test="checkout"]').click();
    await page.locator('[data-test="cancel"]').click();
    await expect(page).toHaveURL(/cart/);
    await page.screenshot({ path: 'tests/screenshots/23-cancel-checkout.png', fullPage: true });
  });

});

// ─────────────────────────────────────────────
// 5. NAVIGATION & MENU
// ─────────────────────────────────────────────
test.describe('Navigation & Sidebar Menu', () => {

  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test('Sidebar menu opens and shows all links', async ({ page }) => {
    await page.click('#react-burger-menu-btn');
    await expect(page.locator('#inventory_sidebar_link')).toBeVisible();
    await expect(page.locator('#about_sidebar_link')).toBeVisible();
    await expect(page.locator('#logout_sidebar_link')).toBeVisible();
    await expect(page.locator('#reset_sidebar_link')).toBeVisible();
    await page.screenshot({ path: 'tests/screenshots/24-sidebar-menu.png', fullPage: true });
  });

  test('All Items link navigates to inventory', async ({ page }) => {
    await page.locator('[data-test="add-to-cart-sauce-labs-backpack"]').click();
    await page.locator('.shopping_cart_link').click();
    await page.click('#react-burger-menu-btn');
    await page.locator('#inventory_sidebar_link').waitFor({ state: 'visible' });
    await page.click('#inventory_sidebar_link');
    await expect(page).toHaveURL(/inventory/);
    await page.screenshot({ path: 'tests/screenshots/25-all-items-nav.png', fullPage: true });
  });

  test('Reset App State clears cart', async ({ page }) => {
    await page.locator('[data-test="add-to-cart-sauce-labs-backpack"]').click();
    await expect(page.locator('.shopping_cart_badge')).toBeVisible();
    await page.click('#react-burger-menu-btn');
    await page.locator('#reset_sidebar_link').waitFor({ state: 'visible' });
    await page.click('#reset_sidebar_link');
    await expect(page.locator('.shopping_cart_badge')).not.toBeVisible();
    await page.screenshot({ path: 'tests/screenshots/26-reset-state.png', fullPage: true });
  });

});
