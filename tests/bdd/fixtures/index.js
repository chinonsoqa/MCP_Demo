// Custom Playwright Fixtures - BDD Page Object Model
//
// Extends the base test from playwright-bdd with:
//   - loginPage    : LoginPage instance scoped to the current page
//   - registerPage : RegisterPage instance scoped to the current page
//   - testUser     : Unique valid test user generated per test
//   - invalidUser  : Fixed invalid credentials for negative tests
//   - sqlInjectionPayload : SQL injection strings for security tests
//
// Usage in step definitions:
//   const { Given, When, Then } = createBdd(test);

const bddBase = require('playwright-bdd').test;
const { LoginPage }    = require('../pages/LoginPage');
const { RegisterPage } = require('../pages/RegisterPage');

const test = bddBase.extend({

  // Page Object Fixtures

  // Provides a LoginPage instance for the current page
  loginPage: async ({ page }, use) => {
    const loginPage = new LoginPage(page);
    await use(loginPage);
  },

  // Provides a RegisterPage instance for the current page
  registerPage: async ({ page }, use) => {
    const registerPage = new RegisterPage(page);
    await use(registerPage);
  },

  // Data Fixtures

  // Unique valid test user generated per test run
  testUser: async ({}, use) => {
    const timestamp = Date.now();
    await use({
      firstName: 'Test',
      lastName:  'Automator',
      dob:       '1995-06-20',
      gender:    'Male',
      email:     `qatest.${timestamp}@testcraft.io`,
      password:  'Secure@Pass123',
    });
  },

  // Fixed invalid credentials for negative login tests
  invalidUser: async ({}, use) => {
    await use({
      email:    'notregistered@nowhere.com',
      password: 'WrongPassword99',
    });
  },

  // SQL injection payload for security boundary tests
  sqlInjectionPayload: async ({}, use) => {
    await use({
      email:    "' OR '1'='1",
      password: "' OR '1'='1",
    });
  },

  // Invalid email formats for email validation boundary tests
  invalidEmails: async ({}, use) => {
    await use([
      'plaintext',
      'missing@domain',
      '@nodomain.com',
      'spaces in@email.com',
      'double@@at.com',
    ]);
  },
});

module.exports = { test };
