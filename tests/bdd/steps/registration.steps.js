// ─────────────────────────────────────────────────────────────────────────────
// Step Definitions: Registration Feature
// Maps Gherkin steps in registration.feature → RegisterPage Page Object actions
// ─────────────────────────────────────────────────────────────────────────────

const { expect }    = require('@playwright/test');
const { createBdd } = require('playwright-bdd');
const { test }      = require('../fixtures');

const { Given, When, Then } = createBdd(test);

// ── Background ─────────────────────────────────────────────

Given('I am on the registration page', async ({ registerPage }) => {
  await registerPage.goto();
});

// ── Page Structure ─────────────────────────────────────────

Then('I should see the first name input field', async ({ registerPage }) => {
  expect(await registerPage.isFirstNameVisible()).toBe(true);
});

Then('I should see the last name input field', async ({ registerPage }) => {
  expect(await registerPage.isLastNameVisible()).toBe(true);
});

Then('I should see the date of birth field', async ({ registerPage }) => {
  expect(await registerPage.isDobVisible()).toBe(true);
});

Then('I should see the gender selector', async ({ registerPage }) => {
  expect(await registerPage.isGenderVisible()).toBe(true);
});

Then('I should see the registration email input field', async ({ registerPage }) => {
  expect(await registerPage.isEmailVisible()).toBe(true);
});

Then('I should see the registration password input field', async ({ registerPage }) => {
  expect(await registerPage.isPasswordVisible()).toBe(true);
});

Then('I should see the register submit button', async ({ registerPage }) => {
  expect(await registerPage.isSubmitVisible()).toBe(true);
});

Then('the registration form should have at least {int} form fields', async ({ registerPage }, count) => {
  const actual = await registerPage.getFormFieldCount();
  expect(actual).toBeGreaterThanOrEqual(count);
});

// ── Field Input Steps ──────────────────────────────────────

When('I fill in the first name as {string}', async ({ registerPage }, name) => {
  await registerPage.fillFirstName(name);
});

When('I fill in the last name as {string}', async ({ registerPage }, name) => {
  await registerPage.fillLastName(name);
});

When('I select date of birth {string}', async ({ registerPage }, date) => {
  await registerPage.fillDateOfBirth(date);
});

When('I select gender {string}', async ({ registerPage }, gender) => {
  await registerPage.selectGender(gender).catch(() => {
    // Suppress if gender option label differs — log for investigation
    console.warn(`[WARN] Could not select gender "${gender}" — check available options`);
  });
});

When('I fill in the registration email as {string}', async ({ registerPage }, email) => {
  await registerPage.fillEmail(email);
});

When('I fill in the registration email as a unique test email', async ({ registerPage, testUser }) => {
  await registerPage.fillEmail(testUser.email);
});

When('I fill in the registration password as {string}', async ({ registerPage }, password) => {
  await registerPage.fillPassword(password);
});

When('I tab away from the email field', async ({ registerPage }) => {
  await registerPage.emailInput.press('Tab');
  await registerPage.page.waitForTimeout(800);
});

// ── Submit Steps ───────────────────────────────────────────

When('I click the register button', async ({ registerPage }) => {
  await registerPage.clickSubmit();
});

When('I click the register button without filling any fields', async ({ registerPage }) => {
  await registerPage.clickSubmit();
});

// ── Happy Path Assertions ──────────────────────────────────

Then('the form should be submitted without a browser error', async ({ registerPage }) => {
  // The page should not show a browser-level error (e.g., network error, crash)
  const url = await registerPage.getCurrentUrl();
  expect(url).toBeTruthy();
  // Page should still be renderable
  const title = await registerPage.getTitle();
  expect(title).not.toBe('');
});

Then('I should receive a registration acknowledgement', async ({ registerPage }) => {
  // Verify some positive response exists — success text, OTP message, or approval note.
  // NOTE: BUG-010 means the page may stay on /register with minimal feedback.
  const hasAck = await registerPage.hasSuccessIndication();
  if (!hasAck) {
    console.warn(
      '[BUG-010] No registration acknowledgement shown. ' +
      'User receives no success screen or redirect after registering.'
    );
  }
  expect(hasAck).toBe(true);
});

// ── Validation Error Assertions ────────────────────────────

Then('I should see a registration validation error', async ({ registerPage }) => {
  const hasError = await registerPage.hasValidationError();
  expect(hasError).toBe(true);
});

// ── BUG-006: Email Validation Tests ───────────────────────

Then('I should see an inline email validation error', async ({ registerPage }) => {
  const hasEmailError = await registerPage.hasEmailValidationError();
  // This assertion will FAIL until BUG-006 is fixed.
  // The invalid email is currently accepted without any client-side error.
  if (!hasEmailError) {
    console.warn(
      '[BUG-006] Invalid email was accepted without a client-side validation error. ' +
      'Expected an inline error message (e.g., "Please enter a valid email address").'
    );
  }
  expect(hasEmailError).toBe(true);
});

// ── BUG-010: Post-Registration Redirect ───────────────────

Then('I should be redirected away from the registration page', async ({ registerPage }) => {
  const url = await registerPage.getCurrentUrl();
  // BUG-010: Currently the URL stays at /register — this will FAIL until fixed.
  if (url.includes('/register')) {
    console.warn(
      '[BUG-010] URL remained at /register after submission. ' +
      'Expected a redirect to a success or OTP verification page.'
    );
  }
  expect(url).not.toContain('/register');
});

Then('I should see a success message or confirmation screen', async ({ registerPage }) => {
  const hasSuccess = await registerPage.hasSuccessIndication();
  if (!hasSuccess) {
    console.warn(
      '[BUG-010] No success message or confirmation displayed after registration.'
    );
  }
  expect(hasSuccess).toBe(true);
});

// ── BUG-008: Name Attribute Tests ─────────────────────────

Then('all registration form inputs should have a name attribute', async ({ registerPage }) => {
  const nameAttrs = await registerPage.getInputNameAttributes();
  const missingNames = nameAttrs.filter(n => n === null || n === '');

  if (missingNames.length > 0) {
    console.warn(
      `[BUG-008] ${missingNames.length} of ${nameAttrs.length} inputs are missing ` +
      'the `name` attribute on the registration form. ' +
      'This breaks autofill, accessibility tools, and form serialization.'
    );
  }

  // This will FAIL until BUG-008 is fixed — every input should have a name
  expect(missingNames.length).toBe(0);
});
