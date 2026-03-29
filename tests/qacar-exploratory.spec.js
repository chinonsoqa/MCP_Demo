// @ts-check
const { test, expect } = require('@playwright/test');
const path = require('path');
const fs = require('fs');

const BASE_URL = 'https://www.qacar.online';
const SCREENSHOTS_DIR = path.join(__dirname, '..', 'reports', 'qacar-screenshots');

// Ensure screenshots directory exists
if (!fs.existsSync(SCREENSHOTS_DIR)) {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}

// Helper to save screenshot with descriptive name
async function capture(page, name) {
  const filePath = path.join(SCREENSHOTS_DIR, `${name}.png`);
  await page.screenshot({ path: filePath, fullPage: true });
  console.log(`[SCREENSHOT] Saved: ${name}.png`);
  return filePath;
}

// ============================================================
// SUITE 1: Homepage & Navigation
// ============================================================
test.describe('ET-01: Homepage & Navigation', () => {

  test('ET-01-01: Homepage loads and displays key elements', async ({ page }) => {
    console.log('\n[LIVE] Navigating to homepage...');
    const response = await page.goto(BASE_URL, { waitUntil: 'networkidle' });

    console.log('[LIVE] Checking HTTP response status...');
    expect(response.status()).toBeLessThan(400);

    await capture(page, '01-homepage-load');

    // Verify hero section
    console.log('[LIVE] Verifying hero headline...');
    const hero = page.locator('text=Book your trip in seconds');
    await expect(hero).toBeVisible({ timeout: 10000 });

    // Verify nav links
    console.log('[LIVE] Verifying navigation links...');
    await expect(page.locator('a[href="/schedules"]')).toBeVisible();
    await expect(page.locator('a[href="/login"]')).toBeVisible();
    await expect(page.locator('a[href="/register"]')).toBeVisible();

    // Verify footer
    console.log('[LIVE] Checking footer...');
    const footer = page.locator('footer, [class*="footer"]');
    if (await footer.count() > 0) {
      await expect(footer.first()).toBeVisible();
    }

    await capture(page, '01-homepage-verified');
    console.log('[RESULT] Homepage loaded successfully.');
  });

  test('ET-01-02: Navigation links are functional', async ({ page }) => {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    console.log('\n[LIVE] Testing main navigation links...');

    const navLinks = [
      { label: 'Schedules', href: '/schedules' },
      { label: 'About Us', href: '/about-us' },
      { label: 'Site Map', href: '/site-map' },
    ];

    for (const link of navLinks) {
      console.log(`[LIVE] Clicking "${link.label}" nav link...`);
      await page.goto(BASE_URL + link.href, { waitUntil: 'networkidle' });
      const status = await page.evaluate(() => document.readyState);
      console.log(`[RESULT] ${link.label} page state: ${status}, URL: ${page.url()}`);
      await capture(page, `01-nav-${link.label.toLowerCase().replace(/\s/g, '-')}`);
    }
  });

  test('ET-01-03: Broken links - Contact Us and API-Doc pages', async ({ page }) => {
    console.log('\n[LIVE] Testing Contact Us page (/contact-us)...');
    const contactResponse = await page.goto(`${BASE_URL}/contact-us`);
    const contactStatus = contactResponse?.status();
    console.log(`[RESULT] /contact-us HTTP status: ${contactStatus}`);
    await capture(page, '01-contact-us-page');

    console.log('\n[LIVE] Testing API-Doc page (/api-doc)...');
    const apiResponse = await page.goto(`${BASE_URL}/api-doc`);
    const apiStatus = apiResponse?.status();
    console.log(`[RESULT] /api-doc HTTP status: ${apiStatus}`);
    await capture(page, '01-api-doc-page');

    // Document findings (soft assertions - these are known issues found in exploration)
    if (contactStatus >= 400) {
      console.log('[BUG FOUND] /contact-us returns HTTP ' + contactStatus);
    }
    if (apiStatus >= 400) {
      console.log('[BUG FOUND] /api-doc returns HTTP ' + apiStatus);
    }
  });

});

// ============================================================
// SUITE 2: Booking Search Form (Homepage)
// ============================================================
test.describe('ET-02: Booking Search Form', () => {

  test('ET-02-01: Search form is visible with all required fields', async ({ page }) => {
    console.log('\n[LIVE] Navigating to homepage for booking form test...');
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });

    await capture(page, '02-search-form-initial');

    console.log('[LIVE] Looking for Origin/From field...');
    const fromField = page.locator('select, [name*="from"], [name*="origin"], [placeholder*="From"], [placeholder*="Origin"]').first();
    const toField = page.locator('select, [name*="to"], [name*="destination"], [placeholder*="To"], [placeholder*="Dest"]').last();

    const fromVisible = await fromField.isVisible().catch(() => false);
    const toVisible = await toField.isVisible().catch(() => false);

    console.log(`[LIVE] From field visible: ${fromVisible}`);
    console.log(`[LIVE] To field visible: ${toVisible}`);

    // Check for date picker
    const dateField = page.locator('[type="date"], [name*="date"], [placeholder*="date"]').first();
    const dateVisible = await dateField.isVisible().catch(() => false);
    console.log(`[LIVE] Date field visible: ${dateVisible}`);

    // Check search button
    const searchBtn = page.locator('button[type="submit"], button:has-text("Search"), input[type="submit"]').first();
    const searchBtnVisible = await searchBtn.isVisible().catch(() => false);
    console.log(`[LIVE] Search button visible: ${searchBtnVisible}`);

    await capture(page, '02-search-form-elements');
  });

  test('ET-02-02: Search form - Submit without filling fields (validation)', async ({ page }) => {
    console.log('\n[LIVE] Testing empty form submission...');
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });

    const searchBtn = page.locator('button[type="submit"], button:has-text("Search"), input[type="submit"]').first();

    if (await searchBtn.isVisible().catch(() => false)) {
      console.log('[LIVE] Clicking Search without filling fields...');
      await searchBtn.click();
      await page.waitForTimeout(1500);
      await capture(page, '02-search-empty-validation');

      const pageContent = await page.content();
      const hasValidation = pageContent.includes('required') ||
        pageContent.includes('error') ||
        pageContent.includes('invalid') ||
        pageContent.includes('Please');
      console.log(`[LIVE] Validation message present: ${hasValidation}`);
    } else {
      console.log('[SKIP] Search button not found for empty validation test.');
    }
  });

  test('ET-02-03: Search form - Select origin and destination, perform search', async ({ page }) => {
    console.log('\n[LIVE] Testing full booking search flow...');
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });

    await capture(page, '02-before-search');

    // Try to interact with the form
    const selects = await page.locator('select').all();
    console.log(`[LIVE] Found ${selects.length} select elements on page`);

    if (selects.length >= 2) {
      // Select origin
      console.log('[LIVE] Selecting Lagos as origin...');
      await selects[0].selectOption({ label: 'Lagos' }).catch(async () => {
        await selects[0].selectOption({ index: 1 });
      });

      // Select destination
      console.log('[LIVE] Selecting Abuja as destination...');
      await selects[1].selectOption({ label: 'Abuja' }).catch(async () => {
        await selects[1].selectOption({ index: 2 });
      });
    }

    // Set date
    const dateInput = page.locator('[type="date"]').first();
    if (await dateInput.isVisible().catch(() => false)) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const dateStr = tomorrow.toISOString().split('T')[0];
      console.log(`[LIVE] Setting travel date to ${dateStr}...`);
      await dateInput.fill(dateStr);
    }

    await capture(page, '02-search-filled');

    // Submit search
    const searchBtn = page.locator('button[type="submit"], button:has-text("Search"), input[type="submit"]').first();
    if (await searchBtn.isVisible().catch(() => false)) {
      console.log('[LIVE] Clicking Search button...');
      await searchBtn.click();
      await page.waitForTimeout(3000);
      await capture(page, '02-search-results');
      console.log(`[LIVE] After search, current URL: ${page.url()}`);

      const resultsContent = await page.content();
      if (resultsContent.toLowerCase().includes('no trip') ||
          resultsContent.toLowerCase().includes('no schedule') ||
          resultsContent.toLowerCase().includes('not found')) {
        console.log('[LIVE] Search shows no results / no trips found');
      } else {
        console.log('[LIVE] Search results are displayed');
      }
    }
  });

  test('ET-02-04: Same origin and destination validation', async ({ page }) => {
    console.log('\n[LIVE] Testing same origin and destination...');
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });

    const selects = await page.locator('select').all();

    if (selects.length >= 2) {
      // Select same city for both
      console.log('[LIVE] Setting origin AND destination to Lagos...');
      await selects[0].selectOption({ label: 'Lagos' }).catch(async () => {
        await selects[0].selectOption({ index: 1 });
      });
      await selects[1].selectOption({ label: 'Lagos' }).catch(async () => {
        await selects[1].selectOption({ index: 1 });
      });

      const dateInput = page.locator('[type="date"]').first();
      if (await dateInput.isVisible().catch(() => false)) {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        await dateInput.fill(tomorrow.toISOString().split('T')[0]);
      }

      const searchBtn = page.locator('button[type="submit"], button:has-text("Search"), input[type="submit"]').first();
      if (await searchBtn.isVisible().catch(() => false)) {
        await searchBtn.click();
        await page.waitForTimeout(2000);
        await capture(page, '02-same-origin-destination');

        const content = await page.content();
        const hasError = content.toLowerCase().includes('same') ||
          content.toLowerCase().includes('different') ||
          content.toLowerCase().includes('invalid');
        console.log(`[RESULT] Validation for same origin/destination: ${hasError ? 'Error shown' : 'No validation message found'}`);
      }
    }
  });

  test('ET-02-05: Past date validation', async ({ page }) => {
    console.log('\n[LIVE] Testing past date selection...');
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });

    const dateInput = page.locator('[type="date"]').first();
    if (await dateInput.isVisible().catch(() => false)) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const pastDate = yesterday.toISOString().split('T')[0];
      console.log(`[LIVE] Entering past date: ${pastDate}...`);
      await dateInput.fill(pastDate);

      const selects = await page.locator('select').all();
      if (selects.length >= 2) {
        await selects[0].selectOption({ index: 1 }).catch(() => {});
        await selects[1].selectOption({ index: 2 }).catch(() => {});
      }

      const searchBtn = page.locator('button[type="submit"], button:has-text("Search"), input[type="submit"]').first();
      if (await searchBtn.isVisible().catch(() => false)) {
        await searchBtn.click();
        await page.waitForTimeout(2000);
        await capture(page, '02-past-date-validation');

        const content = await page.content();
        const hasDateError = content.toLowerCase().includes('past') ||
          content.toLowerCase().includes('invalid date') ||
          content.toLowerCase().includes('future');
        console.log(`[RESULT] Past date validation: ${hasDateError ? 'Validation shown' : 'No validation for past date - potential bug'}`);
      }
    }
  });
});

// ============================================================
// SUITE 3: Schedules Page
// ============================================================
test.describe('ET-03: Schedules Page', () => {

  test('ET-03-01: Schedules page loads and displays data', async ({ page }) => {
    console.log('\n[LIVE] Navigating to /schedules...');
    await page.goto(`${BASE_URL}/schedules`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(5000); // Wait for async data load

    await capture(page, '03-schedules-page-initial');

    const content = await page.content();
    const isLoading = content.toLowerCase().includes('loading schedules');
    const hasSchedules = content.toLowerCase().includes('lagos') ||
      content.toLowerCase().includes('abuja') ||
      content.toLowerCase().includes('departure') ||
      content.toLowerCase().includes('price') ||
      content.toLowerCase().includes('seat');

    console.log(`[LIVE] Loading state still present: ${isLoading}`);
    console.log(`[LIVE] Schedule data visible: ${hasSchedules}`);

    if (isLoading && !hasSchedules) {
      console.log('[BUG FOUND] Schedules page stuck on "Loading schedules…" - API data not loading');
    }

    await capture(page, '03-schedules-page-loaded');
  });

  test('ET-03-02: Schedule card interactions - Book button', async ({ page }) => {
    console.log('\n[LIVE] Testing schedule booking buttons...');
    await page.goto(`${BASE_URL}/schedules`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(5000);

    const bookButtons = page.locator('button:has-text("Book"), a:has-text("Book"), button:has-text("Select")');
    const bookCount = await bookButtons.count();
    console.log(`[LIVE] Book buttons found: ${bookCount}`);

    if (bookCount > 0) {
      console.log('[LIVE] Clicking first Book button...');
      await bookButtons.first().click();
      await page.waitForTimeout(2000);
      await capture(page, '03-booking-flow-triggered');
      console.log(`[LIVE] URL after booking click: ${page.url()}`);
    } else {
      console.log('[INFO] No Book buttons found (possibly due to loading failure)');
    }

    await capture(page, '03-schedules-book-result');
  });
});

// ============================================================
// SUITE 4: User Registration
// ============================================================
test.describe('ET-04: User Registration', () => {

  test('ET-04-01: Registration form loads with all fields', async ({ page }) => {
    console.log('\n[LIVE] Navigating to /register...');
    await page.goto(`${BASE_URL}/register`, { waitUntil: 'networkidle' });
    await capture(page, '04-register-page-initial');

    const inputs = await page.locator('input, select, textarea').all();
    console.log(`[LIVE] Found ${inputs.length} form fields on registration page`);

    for (const input of inputs) {
      const type = await input.getAttribute('type').catch(() => 'N/A');
      const name = await input.getAttribute('name').catch(() => 'N/A');
      const placeholder = await input.getAttribute('placeholder').catch(() => 'N/A');
      console.log(`  - Field: type=${type}, name=${name}, placeholder=${placeholder}`);
    }

    await capture(page, '04-register-form-elements');
  });

  test('ET-04-02: Registration - Empty form submission validation', async ({ page }) => {
    console.log('\n[LIVE] Testing empty registration form submission...');
    await page.goto(`${BASE_URL}/register`, { waitUntil: 'networkidle' });

    const submitBtn = page.locator('button[type="submit"], button:has-text("Register"), button:has-text("Sign Up"), button:has-text("Create")').first();

    if (await submitBtn.isVisible().catch(() => false)) {
      console.log('[LIVE] Clicking Register without filling fields...');
      await submitBtn.click();
      await page.waitForTimeout(2000);
      await capture(page, '04-register-empty-validation');

      const content = await page.content();
      const hasValidation = content.includes('required') ||
        content.includes('error') ||
        content.includes('invalid') ||
        content.toLowerCase().includes('please fill');
      console.log(`[LIVE] Validation messages present: ${hasValidation}`);
    }
  });

  test('ET-04-03: Registration - Invalid email format', async ({ page }) => {
    console.log('\n[LIVE] Testing invalid email format on registration...');
    await page.goto(`${BASE_URL}/register`, { waitUntil: 'networkidle' });

    const emailInput = page.locator('[type="email"], [name*="email"]').first();
    if (await emailInput.isVisible().catch(() => false)) {
      console.log('[LIVE] Entering invalid email: "notanemail"...');
      await emailInput.fill('notanemail');
      await emailInput.press('Tab');
      await page.waitForTimeout(1000);
      await capture(page, '04-register-invalid-email');

      const content = await page.content();
      const hasEmailError = content.toLowerCase().includes('valid email') ||
        content.toLowerCase().includes('email format') ||
        content.toLowerCase().includes('invalid');
      console.log(`[RESULT] Email validation shown: ${hasEmailError}`);
    } else {
      console.log('[SKIP] Email field not found for this test');
    }
  });

  test('ET-04-04: Registration - Full valid form submission', async ({ page }) => {
    console.log('\n[LIVE] Testing full registration form with valid data...');
    await page.goto(`${BASE_URL}/register`, { waitUntil: 'networkidle' });

    const timestamp = Date.now();
    const testEmail = `testuser${timestamp}@testqa.com`;

    // Fill all inputs found
    const nameInputs = page.locator('[name*="name"], [placeholder*="name"], [placeholder*="Name"]');
    const firstNameInput = nameInputs.first();
    if (await firstNameInput.isVisible().catch(() => false)) {
      console.log('[LIVE] Filling first name...');
      await firstNameInput.fill('Test User');
    }

    const emailInput = page.locator('[type="email"], [name*="email"]').first();
    if (await emailInput.isVisible().catch(() => false)) {
      console.log(`[LIVE] Filling email: ${testEmail}...`);
      await emailInput.fill(testEmail);
    }

    const passwordInputs = await page.locator('[type="password"]').all();
    for (let i = 0; i < passwordInputs.length; i++) {
      console.log(`[LIVE] Filling password field ${i + 1}...`);
      await passwordInputs[i].fill('TestPass@123');
    }

    // Select gender if present
    const genderSelect = page.locator('select').first();
    if (await genderSelect.isVisible().catch(() => false)) {
      console.log('[LIVE] Selecting gender...');
      await genderSelect.selectOption({ index: 1 }).catch(() => {});
    }

    // Fill phone if present
    const phoneInput = page.locator('[type="tel"], [name*="phone"]').first();
    if (await phoneInput.isVisible().catch(() => false)) {
      console.log('[LIVE] Filling phone number...');
      await phoneInput.fill('+2348012345678');
    }

    await capture(page, '04-register-filled-form');

    const submitBtn = page.locator('button[type="submit"], button:has-text("Register"), button:has-text("Sign Up")').first();
    if (await submitBtn.isVisible().catch(() => false)) {
      console.log('[LIVE] Submitting registration form...');
      await submitBtn.click();
      await page.waitForTimeout(3000);
      await capture(page, '04-register-submission-result');
      console.log(`[LIVE] URL after registration: ${page.url()}`);

      const content = await page.content();
      if (content.toLowerCase().includes('success') ||
          content.toLowerCase().includes('otp') ||
          content.toLowerCase().includes('approval') ||
          content.toLowerCase().includes('verify')) {
        console.log('[RESULT] Registration success response received');
      } else if (content.toLowerCase().includes('error') || content.toLowerCase().includes('already')) {
        console.log('[RESULT] Registration error received');
      }
    }
  });
});

// ============================================================
// SUITE 5: Login Flow
// ============================================================
test.describe('ET-05: Login Flow', () => {

  test('ET-05-01: Login page loads with all form elements', async ({ page }) => {
    console.log('\n[LIVE] Navigating to /login...');
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    await capture(page, '05-login-page-initial');

    const inputs = await page.locator('input').all();
    console.log(`[LIVE] Found ${inputs.length} input fields on login page`);

    for (const input of inputs) {
      const type = await input.getAttribute('type').catch(() => 'N/A');
      const name = await input.getAttribute('name').catch(() => 'N/A');
      console.log(`  - Input: type=${type}, name=${name}`);
    }

    await capture(page, '05-login-form-elements');
  });

  test('ET-05-02: Login - Empty credentials validation', async ({ page }) => {
    console.log('\n[LIVE] Testing login with empty credentials...');
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });

    const loginBtn = page.locator('button[type="submit"], button:has-text("Log in"), button:has-text("Login"), button:has-text("Sign in")').first();

    if (await loginBtn.isVisible().catch(() => false)) {
      console.log('[LIVE] Clicking Login without any credentials...');
      await loginBtn.click();
      await page.waitForTimeout(2000);
      await capture(page, '05-login-empty-validation');

      const content = await page.content();
      const hasError = content.toLowerCase().includes('required') ||
        content.toLowerCase().includes('error') ||
        content.toLowerCase().includes('invalid');
      console.log(`[RESULT] Empty login validation: ${hasError ? 'Error shown' : 'No validation - potential issue'}`);
    }
  });

  test('ET-05-03: Login - Invalid credentials', async ({ page }) => {
    console.log('\n[LIVE] Testing login with invalid credentials...');
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });

    const emailInput = page.locator('[type="email"], [name*="email"], [placeholder*="email"]').first();
    const passwordInput = page.locator('[type="password"]').first();

    if (await emailInput.isVisible().catch(() => false)) {
      console.log('[LIVE] Entering invalid email: "wrong@test.com"...');
      await emailInput.fill('wrong@test.com');
    }

    if (await passwordInput.isVisible().catch(() => false)) {
      console.log('[LIVE] Entering invalid password: "WrongPass123"...');
      await passwordInput.fill('WrongPass123');
    }

    const loginBtn = page.locator('button[type="submit"], button:has-text("Log in"), button:has-text("Login")').first();
    if (await loginBtn.isVisible().catch(() => false)) {
      console.log('[LIVE] Clicking Login with invalid credentials...');
      await loginBtn.click();
      await page.waitForTimeout(3000);
      await capture(page, '05-login-invalid-credentials');

      const content = await page.content();
      const hasAuthError = content.toLowerCase().includes('invalid') ||
        content.toLowerCase().includes('incorrect') ||
        content.toLowerCase().includes('not found') ||
        content.toLowerCase().includes('unauthorized') ||
        content.toLowerCase().includes('wrong');
      console.log(`[RESULT] Invalid credentials error shown: ${hasAuthError}`);
      console.log(`[LIVE] URL after failed login: ${page.url()}`);
    }
  });

  test('ET-05-04: Login - SQL injection attempt (security check)', async ({ page }) => {
    console.log('\n[LIVE] Testing SQL injection on login form (security check)...');
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });

    const emailInput = page.locator('[type="email"], [name*="email"], [placeholder*="email"]').first();
    const passwordInput = page.locator('[type="password"]').first();

    if (await emailInput.isVisible().catch(() => false)) {
      console.log('[LIVE] Entering SQL injection payload...');
      await emailInput.fill("' OR '1'='1");
    }

    if (await passwordInput.isVisible().catch(() => false)) {
      await passwordInput.fill("' OR '1'='1");
    }

    const loginBtn = page.locator('button[type="submit"], button:has-text("Log in"), button:has-text("Login")').first();
    if (await loginBtn.isVisible().catch(() => false)) {
      await loginBtn.click();
      await page.waitForTimeout(3000);
      await capture(page, '05-login-sql-injection');

      const url = page.url();
      const content = await page.content();
      const wasProtected = !url.includes('/dashboard') && !content.toLowerCase().includes('welcome');
      console.log(`[RESULT] SQL injection protection: ${wasProtected ? 'PROTECTED' : 'POTENTIAL VULNERABILITY'}`);
    }
  });

  test('ET-05-05: Login page - Register link works', async ({ page }) => {
    console.log('\n[LIVE] Verifying "Sign Up / Register" link on login page...');
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });

    const registerLink = page.locator('a[href="/register"], a:has-text("Register"), a:has-text("Sign up"), a:has-text("Sign Up")').first();
    const isVisible = await registerLink.isVisible().catch(() => false);
    console.log(`[LIVE] Register link visible on login page: ${isVisible}`);

    if (isVisible) {
      await registerLink.click();
      await page.waitForTimeout(1500);
      console.log(`[RESULT] Redirected to: ${page.url()}`);
      await capture(page, '05-login-to-register-link');
      expect(page.url()).toContain('/register');
    }
  });
});

// ============================================================
// SUITE 6: Site Map Page
// ============================================================
test.describe('ET-06: Site Map & About Us', () => {

  test('ET-06-01: Site Map page content and links', async ({ page }) => {
    console.log('\n[LIVE] Navigating to /site-map...');
    await page.goto(`${BASE_URL}/site-map`, { waitUntil: 'networkidle' });
    await capture(page, '06-sitemap-page');

    const links = await page.locator('a').all();
    console.log(`[LIVE] Total links on site-map page: ${links.length}`);

    for (const link of links.slice(0, 15)) {
      const href = await link.getAttribute('href').catch(() => '');
      const text = await link.textContent().catch(() => '');
      if (href && !href.startsWith('http') && href !== '#') {
        console.log(`  - Internal link: ${text?.trim() || 'no text'} -> ${href}`);
      }
    }
  });

  test('ET-06-02: About Us page content', async ({ page }) => {
    console.log('\n[LIVE] Navigating to /about-us...');
    await page.goto(`${BASE_URL}/about-us`, { waitUntil: 'networkidle' });
    await capture(page, '06-about-us-page');

    const headings = await page.locator('h1, h2, h3').all();
    console.log(`[LIVE] Found ${headings.length} headings on About Us page`);

    for (const heading of headings) {
      const text = await heading.textContent().catch(() => '');
      console.log(`  - Heading: ${text?.trim()}`);
    }
  });
});

// ============================================================
// SUITE 7: Responsiveness & UI/UX
// ============================================================
test.describe('ET-07: Responsiveness & UI/UX', () => {

  test('ET-07-01: Mobile viewport - Homepage', async ({ page }) => {
    console.log('\n[LIVE] Testing mobile viewport (375x812 - iPhone)...');
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await capture(page, '07-mobile-homepage');

    // Check if navigation is accessible on mobile
    const mobileMenuBtn = page.locator('[class*="hamburger"], [class*="menu-toggle"], [aria-label*="menu"]').first();
    const hasMobileMenu = await mobileMenuBtn.isVisible().catch(() => false);
    console.log(`[LIVE] Mobile hamburger menu present: ${hasMobileMenu}`);

    // Check if hero text is visible
    const hero = page.locator('text=Book your trip');
    const heroVisible = await hero.isVisible().catch(() => false);
    console.log(`[LIVE] Hero text visible on mobile: ${heroVisible}`);
  });

  test('ET-07-02: Tablet viewport - Homepage', async ({ page }) => {
    console.log('\n[LIVE] Testing tablet viewport (768x1024 - iPad)...');
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await capture(page, '07-tablet-homepage');
    console.log('[RESULT] Tablet view captured.');
  });

  test('ET-07-03: Desktop viewport - Homepage', async ({ page }) => {
    console.log('\n[LIVE] Testing desktop viewport (1920x1080)...');
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await capture(page, '07-desktop-homepage');
    console.log('[RESULT] Desktop view captured.');
  });

  test('ET-07-04: Page title and meta information', async ({ page }) => {
    console.log('\n[LIVE] Checking page titles and meta data...');
    const pages = [
      { url: BASE_URL, name: 'Homepage' },
      { url: `${BASE_URL}/login`, name: 'Login' },
      { url: `${BASE_URL}/register`, name: 'Register' },
      { url: `${BASE_URL}/schedules`, name: 'Schedules' },
    ];

    for (const p of pages) {
      await page.goto(p.url, { waitUntil: 'networkidle' });
      const title = await page.title();
      console.log(`[LIVE] ${p.name} page title: "${title}"`);
    }
  });
});

// ============================================================
// SUITE 8: Performance & Accessibility
// ============================================================
test.describe('ET-08: Performance & Accessibility Checks', () => {

  test('ET-08-01: Homepage load time check', async ({ page }) => {
    console.log('\n[LIVE] Measuring homepage load time...');
    const startTime = Date.now();
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    const loadTime = Date.now() - startTime;
    console.log(`[RESULT] Homepage load time: ${loadTime}ms`);

    if (loadTime > 5000) {
      console.log('[WARNING] Page load time exceeds 5 seconds - performance concern');
    } else if (loadTime > 3000) {
      console.log('[WARNING] Page load time between 3-5 seconds - acceptable but could be improved');
    } else {
      console.log('[PASS] Page loads within acceptable time');
    }
  });

  test('ET-08-02: Basic accessibility - Images have alt text', async ({ page }) => {
    console.log('\n[LIVE] Checking images for alt text...');
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });

    const images = await page.locator('img').all();
    console.log(`[LIVE] Found ${images.length} images`);

    let imagesWithoutAlt = 0;
    for (const img of images) {
      const alt = await img.getAttribute('alt').catch(() => null);
      const src = await img.getAttribute('src').catch(() => '');
      if (!alt) {
        imagesWithoutAlt++;
        console.log(`[A11Y ISSUE] Image missing alt text: ${src}`);
      }
    }
    console.log(`[RESULT] Images without alt text: ${imagesWithoutAlt}/${images.length}`);
  });

  test('ET-08-03: Basic accessibility - Form labels', async ({ page }) => {
    console.log('\n[LIVE] Checking form labels on login page...');
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });

    const inputs = await page.locator('input:not([type="hidden"])').all();
    console.log(`[LIVE] Found ${inputs.length} visible input fields`);

    for (const input of inputs) {
      const id = await input.getAttribute('id').catch(() => null);
      const ariaLabel = await input.getAttribute('aria-label').catch(() => null);
      const placeholder = await input.getAttribute('placeholder').catch(() => null);

      if (id) {
        const label = await page.locator(`label[for="${id}"]`).count();
        if (label === 0 && !ariaLabel) {
          console.log(`[A11Y ISSUE] Input #${id} has no associated label`);
        }
      } else if (!ariaLabel && !placeholder) {
        console.log('[A11Y ISSUE] Input has no label, aria-label, or placeholder');
      }
    }
  });

  test('ET-08-04: Console errors check on all main pages', async ({ page }) => {
    console.log('\n[LIVE] Monitoring console errors on main pages...');
    const consoleErrors = {};

    const mainPages = [
      { url: BASE_URL, name: 'Homepage' },
      { url: `${BASE_URL}/schedules`, name: 'Schedules' },
      { url: `${BASE_URL}/login`, name: 'Login' },
      { url: `${BASE_URL}/register`, name: 'Register' },
    ];

    for (const p of mainPages) {
      const errors = [];
      page.on('console', msg => {
        if (msg.type() === 'error') errors.push(msg.text());
      });

      await page.goto(p.url, { waitUntil: 'networkidle' });
      await page.waitForTimeout(3000);

      consoleErrors[p.name] = errors;
      if (errors.length > 0) {
        console.log(`[LIVE] ${p.name} console errors (${errors.length}):`);
        errors.forEach(e => console.log(`  - ${e}`));
      } else {
        console.log(`[LIVE] ${p.name}: No console errors`);
      }
      page.removeAllListeners('console');
    }

    await capture(page, '08-final-page-state');
  });
});
