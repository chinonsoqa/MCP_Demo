// ─────────────────────────────────────────────────────────────────────────────
// Step Definitions: Login Feature
// Maps Gherkin steps in login.feature → LoginPage Page Object actions
// ─────────────────────────────────────────────────────────────────────────────

const { expect }     = require('@playwright/test');
const { createBdd }  = require('playwright-bdd');
const { test }       = require('../fixtures');

const { Given, When, Then } = createBdd(test);

// ── Background ────────────────────────────────────────────

Given('I am on the login page', async ({ loginPage }) => {
  await loginPage.goto();
});

// ── Page Structure ────────────────────────────────────────

Then('I should see the email input field', async ({ loginPage }) => {
  expect(await loginPage.isEmailInputVisible()).toBe(true);
});

Then('I should see the password input field', async ({ loginPage }) => {
  expect(await loginPage.isPasswordInputVisible()).toBe(true);
});

Then('I should see the login button', async ({ loginPage }) => {
  expect(await loginPage.isLoginButtonVisible()).toBe(true);
});

Then('I should see the register link', async ({ loginPage }) => {
  expect(await loginPage.isRegisterLinkVisible()).toBe(true);
});

// ── Navigation ────────────────────────────────────────────

When('I click the register link', async ({ loginPage }) => {
  await loginPage.clickRegisterLink();
});

Then('I should be redirected to the registration page', async ({ loginPage }) => {
  const url = await loginPage.getCurrentUrl();
  expect(url).toContain('/register');
});

// ── Form Input Steps ─────────────────────────────────────

When('I enter email {string}', async ({ loginPage }, email) => {
  await loginPage.fillEmail(email);
});

When('I enter password {string}', async ({ loginPage }, password) => {
  await loginPage.fillPassword(password);
});

// ── Login Button ─────────────────────────────────────────

When('I click the login button', async ({ loginPage }) => {
  await loginPage.clickLogin();
});

When('I click the login button without entering any credentials', async ({ loginPage }) => {
  await loginPage.clickLogin();
});

// ── Validation Assertions ─────────────────────────────────

Then('I should see a validation error message', async ({ loginPage }) => {
  const hasError = await loginPage.hasValidationError();
  expect(hasError).toBe(true);
});

Then('I should see an authentication error', async ({ loginPage }) => {
  const errorText = await loginPage.getErrorMessage();
  expect(errorText).not.toBeNull();

  // Also check page content for auth error indicators
  const hasAuthError = await loginPage.hasValidationError();
  expect(hasAuthError).toBe(true);
});

Then('I should remain on the login page', async ({ loginPage }) => {
  const url = await loginPage.getCurrentUrl();
  expect(url).toContain('/login');
});

// ── Security Assertions ───────────────────────────────────

Then('I should not be authenticated', async ({ loginPage }) => {
  const url = await loginPage.getCurrentUrl();
  // Should NOT be on dashboard or any protected route
  expect(url).not.toContain('/dashboard');
  expect(url).not.toContain('/bookings');
  expect(url).not.toContain('/profile');
});

// ── BUG-012: Name Attribute Tests ─────────────────────────

Then('the email input should have a name attribute', async ({ loginPage }) => {
  const nameAttr = await loginPage.getEmailInputNameAttribute();
  // This assertion DOCUMENTS the bug — it will fail until BUG-012 is fixed.
  // Expected: nameAttr to be a non-null, non-empty string
  if (nameAttr === null || nameAttr === '') {
    console.warn(
      '[BUG-012] Email input is missing the `name` attribute. ' +
      'This breaks browser autofill and accessibility tools.'
    );
  }
  expect(nameAttr).not.toBeNull();
});

Then('the password input should have a name attribute', async ({ loginPage }) => {
  const nameAttr = await loginPage.getPasswordInputNameAttribute();
  // This assertion DOCUMENTS the bug — it will fail until BUG-012 is fixed.
  if (nameAttr === null || nameAttr === '') {
    console.warn(
      '[BUG-012] Password input is missing the `name` attribute. ' +
      'This breaks browser autofill and accessibility tools.'
    );
  }
  expect(nameAttr).not.toBeNull();
});
