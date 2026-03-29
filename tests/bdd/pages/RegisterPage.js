// ─────────────────────────────────────────────────────────────────────────────
// Page Object: RegisterPage
// URL: https://www.qacar.online/register
//
// Findings from Exploratory Report:
//   BUG-006 — Invalid email format accepted without client-side validation
//   BUG-008 — All 6 form inputs are missing `name` attributes
//   BUG-010 — No redirect or success feedback after registration
//   ET-04-01 — 6 fields: First Name, Last Name, DOB, Gender, Email, Password
//   ET-04-02 — Empty form submission triggers validation
//   ET-04-04 — Admin approval + OTP email verification required post-registration
// ─────────────────────────────────────────────────────────────────────────────

class RegisterPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;

    // Field locators — no `name` attributes (BUG-008), target by placeholder/type
    this.firstNameInput  = page.locator('input[placeholder="First Name"]');
    this.lastNameInput   = page.locator('input[placeholder="Last Name"]');
    this.dobInput        = page.locator('input[placeholder="Date of Birth"], input[type="date"]').first();
    this.genderSelect    = page.locator('select').first();
    this.emailInput      = page.locator('input[type="email"], input[placeholder="Email"]');
    this.passwordInput   = page.locator('input[type="password"], input[placeholder="Password"]');

    this.submitButton    = page.locator('button[type="submit"], button:has-text("Register"), button:has-text("Sign Up"), button:has-text("Create Account")').first();
    this.loginLink       = page.locator('a[href="/login"], a:has-text("Log in"), a:has-text("Login"), a:has-text("Sign in")').first();
    this.errorMessage    = page.locator('[class*="error"], [class*="alert"], [role="alert"]').first();
    this.successMessage  = page.locator('[class*="success"], [class*="confirm"], text=success, text=verify, text=OTP').first();

    // Gender option values (from exploratory test: Male/Female)
    this.genderOptions   = { male: 'Male', female: 'Female' };
  }

  // ── Navigation ───────────────────────────────────────────
  async goto() {
    await this.page.goto('/register', { waitUntil: 'domcontentloaded' });
  }

  // ── Field Actions ────────────────────────────────────────
  async fillFirstName(name) {
    await this.firstNameInput.fill(name);
  }

  async fillLastName(name) {
    await this.lastNameInput.fill(name);
  }

  async fillDateOfBirth(date) {
    // date expected as YYYY-MM-DD
    await this.dobInput.fill(date);
  }

  async selectGender(gender) {
    // gender: 'Male' or 'Female'
    await this.genderSelect.selectOption({ label: gender });
  }

  async fillEmail(email) {
    await this.emailInput.fill(email);
    await this.emailInput.press('Tab'); // trigger blur validation
  }

  async fillPassword(password) {
    await this.passwordInput.fill(password);
  }

  async clickSubmit() {
    await this.submitButton.click();
    await this.page.waitForTimeout(2500);
  }

  async clearAllFields() {
    for (const input of [
      this.firstNameInput, this.lastNameInput,
      this.emailInput, this.passwordInput,
    ]) {
      if (await input.isVisible().catch(() => false)) {
        await input.clear();
      }
    }
  }

  // ── Composite Actions ─────────────────────────────────────
  async fillValidForm(userData) {
    const {
      firstName  = 'Test',
      lastName   = 'User',
      dob        = '1990-01-15',
      gender     = 'Male',
      email,
      password   = 'SecurePass@123',
    } = userData;

    await this.fillFirstName(firstName);
    await this.fillLastName(lastName);
    await this.fillDateOfBirth(dob);
    await this.selectGender(gender).catch(() => {}); // ignore if options differ
    await this.fillEmail(email);
    await this.fillPassword(password);
  }

  async submitEmptyForm() {
    await this.clickSubmit();
  }

  // ── Queries ──────────────────────────────────────────────
  async isFirstNameVisible()  { return this.firstNameInput.isVisible(); }
  async isLastNameVisible()   { return this.lastNameInput.isVisible(); }
  async isDobVisible()        { return this.dobInput.isVisible(); }
  async isGenderVisible()     { return this.genderSelect.isVisible(); }
  async isEmailVisible()      { return this.emailInput.isVisible(); }
  async isPasswordVisible()   { return this.passwordInput.isVisible(); }
  async isSubmitVisible()     { return this.submitButton.isVisible(); }

  async getFormFieldCount() {
    return this.page.locator('input, select, textarea').count();
  }

  async getInputNameAttributes() {
    const inputs = await this.page.locator('input').all();
    const attrs = [];
    for (const input of inputs) {
      attrs.push(await input.getAttribute('name'));
    }
    return attrs;
  }

  async hasValidationError() {
    const content = await this.page.content();
    return (
      content.toLowerCase().includes('required') ||
      content.toLowerCase().includes('error') ||
      content.toLowerCase().includes('invalid') ||
      content.toLowerCase().includes('please fill')
    );
  }

  async hasEmailValidationError() {
    const content = await this.page.content();
    return (
      content.toLowerCase().includes('valid email') ||
      content.toLowerCase().includes('email format') ||
      content.toLowerCase().includes('invalid email')
    );
  }

  async hasSuccessIndication() {
    const content = await this.page.content();
    return (
      content.toLowerCase().includes('success') ||
      content.toLowerCase().includes('otp') ||
      content.toLowerCase().includes('approval') ||
      content.toLowerCase().includes('verify') ||
      content.toLowerCase().includes('registered')
    );
  }

  async getCurrentUrl() {
    return this.page.url();
  }

  async getTitle() {
    return this.page.title();
  }

  async getEmailValue() {
    return this.emailInput.inputValue();
  }

  async isPageOnRegister() {
    return this.page.url().includes('/register');
  }
}

module.exports = { RegisterPage };
