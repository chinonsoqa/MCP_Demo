// ─────────────────────────────────────────────────────────────────────────────
// Page Object: LoginPage
// URL: https://www.qacar.online/login
//
// Findings from Exploratory Report:
//   BUG-012 — Login inputs have no `name` attributes (autofill/accessibility)
//   ET-05-02 — Empty credentials validation works
//   ET-05-03 — Invalid credentials shows error, stays on /login
//   ET-05-04 — SQL injection is blocked
//   ET-05-05 — Register link navigates to /register
// ─────────────────────────────────────────────────────────────────────────────

class LoginPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;

    // Locators — inputs have no `name` attr (BUG-012), so we target by type
    this.emailInput    = page.locator('input[type="email"]');
    this.passwordInput = page.locator('input[type="password"]');
    this.loginButton   = page.locator('button[type="submit"], button:has-text("Log in"), button:has-text("Login"), button:has-text("Sign in")').first();
    this.registerLink  = page.locator('a[href="/register"], a:has-text("Register"), a:has-text("Sign up")').first();
    this.errorMessage  = page.locator('[class*="error"], [class*="alert"], [class*="invalid"], [role="alert"]').first();
    this.pageHeading   = page.locator('h1, h2').first();
  }

  // ── Navigation ───────────────────────────────────────────
  async goto() {
    await this.page.goto('/login', { waitUntil: 'domcontentloaded' });
  }

  // ── Actions ──────────────────────────────────────────────
  async fillEmail(email) {
    await this.emailInput.fill(email);
  }

  async fillPassword(password) {
    await this.passwordInput.fill(password);
  }

  async clickLogin() {
    await this.loginButton.click();
    await this.page.waitForTimeout(2000);
  }

  async login(email, password) {
    await this.fillEmail(email);
    await this.fillPassword(password);
    await this.clickLogin();
  }

  async clickRegisterLink() {
    await this.registerLink.click();
    await this.page.waitForTimeout(1500);
  }

  async clearForm() {
    await this.emailInput.clear();
    await this.passwordInput.clear();
  }

  // ── Queries ──────────────────────────────────────────────
  async isEmailInputVisible()    { return this.emailInput.isVisible(); }
  async isPasswordInputVisible() { return this.passwordInput.isVisible(); }
  async isLoginButtonVisible()   { return this.loginButton.isVisible(); }
  async isRegisterLinkVisible()  { return this.registerLink.isVisible(); }

  async getErrorMessage() {
    try {
      await this.errorMessage.waitFor({ state: 'visible', timeout: 4000 });
      return this.errorMessage.textContent();
    } catch {
      // Fallback: scan full page text for common error phrases
      const content = await this.page.content();
      const patterns = ['invalid', 'incorrect', 'not found', 'unauthorized', 'wrong', 'error'];
      for (const p of patterns) {
        if (content.toLowerCase().includes(p)) return p;
      }
      return null;
    }
  }

  async hasValidationError() {
    const content = await this.page.content();
    return (
      content.toLowerCase().includes('required') ||
      content.toLowerCase().includes('error') ||
      content.toLowerCase().includes('invalid') ||
      content.toLowerCase().includes('please')
    );
  }

  async getCurrentUrl() {
    return this.page.url();
  }

  async getTitle() {
    return this.page.title();
  }

  async getEmailInputNameAttribute() {
    return this.emailInput.getAttribute('name');
  }

  async getPasswordInputNameAttribute() {
    return this.passwordInput.getAttribute('name');
  }

  async getInputCount() {
    return this.page.locator('input:not([type="hidden"])').count();
  }
}

module.exports = { LoginPage };
