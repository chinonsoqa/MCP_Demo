# ─────────────────────────────────────────────────────────────────────────────
# Feature: Login
# Application: QA-TestCraft Travel Booking Service (qacar.online)
#
# Based on Exploratory Test Findings:
#   ET-05-01: Login page has 2 inputs (email + password)
#   ET-05-02: Empty credentials shows validation error
#   ET-05-03: Invalid credentials shows error, user stays on /login
#   ET-05-04: SQL injection is blocked (security)
#   ET-05-05: Register link navigates to /register
#   BUG-012:  Login inputs missing `name` attributes (documented test)
# ─────────────────────────────────────────────────────────────────────────────

Feature: Login Page

  As a registered user of QA-TestCraft Travel Booking Service
  I want to be able to log into my account
  So that I can access the booking dashboard and manage my trips

  Background:
    Given I am on the login page

  # ── Page Structure ────────────────────────────────────────

  Scenario: Login page displays all required elements
    Then I should see the email input field
    And I should see the password input field
    And I should see the login button
    And I should see the register link

  # ── Happy Path ────────────────────────────────────────────

  Scenario: Successful navigation to register from login page
    When I click the register link
    Then I should be redirected to the registration page

  # ── Form Validation ───────────────────────────────────────

  Scenario: User submits login form with empty credentials
    When I click the login button without entering any credentials
    Then I should see a validation error message

  Scenario: User submits login form with empty email only
    When I enter password "TestPass@123"
    And I click the login button
    Then I should see a validation error message

  Scenario: User submits login form with empty password only
    When I enter email "test@example.com"
    And I click the login button
    Then I should see a validation error message

  # ── Negative / Authentication Tests ──────────────────────

  Scenario: Login with invalid credentials shows error
    When I enter email "notregistered@nowhere.com"
    And I enter password "WrongPassword99"
    And I click the login button
    Then I should see an authentication error
    And I should remain on the login page

  Scenario Outline: Login with various invalid email formats
    When I enter email "<email>"
    And I enter password "SomePass@123"
    And I click the login button
    Then I should see a validation error message

    Examples:
      | email             |
      | plaintext         |
      | missing@domain    |
      | @nodomain.com     |

  # ── Security Tests ────────────────────────────────────────

  Scenario: SQL injection attempt is blocked on login
    When I enter email "' OR '1'='1"
    And I enter password "' OR '1'='1"
    And I click the login button
    Then I should not be authenticated
    And I should remain on the login page

  # ── Known Bug Documentation ───────────────────────────────
  # BUG-012: Login page inputs have no `name` attributes
  # This affects browser autofill and screen readers.

  @bug @BUG-012
  Scenario: Login form inputs are missing name attributes (BUG-012)
    Then the email input should have a name attribute
    And the password input should have a name attribute
