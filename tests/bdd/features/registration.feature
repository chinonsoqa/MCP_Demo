# ─────────────────────────────────────────────────────────────────────────────
# Feature: User Registration
# Application: QA-TestCraft Travel Booking Service (qacar.online)
#
# Based on Exploratory Test Findings:
#   ET-04-01: 6 form fields — First Name, Last Name, DOB, Gender, Email, Password
#   ET-04-02: Empty form submission triggers validation
#   ET-04-03: Invalid email "notanemail" — no client-side error shown (BUG-006)
#   ET-04-04: Valid form submits but no redirect or success message (BUG-010)
#   BUG-008:  All 6 form inputs are missing `name` attributes
#   Note:     After registration, admin approval + OTP verification is required
# ─────────────────────────────────────────────────────────────────────────────

Feature: User Registration

  As a new user of QA-TestCraft Travel Booking Service
  I want to create an account on the platform
  So that I can book inter-city trips after admin approval and OTP verification

  Background:
    Given I am on the registration page

  # ── Page Structure ────────────────────────────────────────

  Scenario: Registration page displays all required form fields
    Then I should see the first name input field
    And I should see the last name input field
    And I should see the date of birth field
    And I should see the gender selector
    And I should see the registration email input field
    And I should see the registration password input field
    And I should see the register submit button

  Scenario: Registration page has at least 6 form fields
    Then the registration form should have at least 6 form fields

  # ── Happy Path ────────────────────────────────────────────

  Scenario: User successfully submits a fully completed registration form
    When I fill in the first name as "Jane"
    And I fill in the last name as "Tester"
    And I select date of birth "1992-08-14"
    And I select gender "Male"
    And I fill in the registration email as a unique test email
    And I fill in the registration password as "SecurePass@123"
    And I click the register button
    Then the form should be submitted without a browser error
    And I should receive a registration acknowledgement

  # ── Form Validation — Required Fields ─────────────────────

  Scenario: User submits registration form with all fields empty
    When I click the register button without filling any fields
    Then I should see a registration validation error

  Scenario: User submits registration with only first name filled
    When I fill in the first name as "OnlyFirst"
    And I click the register button
    Then I should see a registration validation error

  Scenario: User submits registration with only email and password
    When I fill in the registration email as "partial@test.com"
    And I fill in the registration password as "Pass@1234"
    And I click the register button
    Then I should see a registration validation error

  # ── Email Validation ──────────────────────────────────────
  # BUG-006: Invalid email format is accepted — no client-side error shown.
  # These scenarios document the EXPECTED behaviour (failing until bug is fixed).

  @bug @BUG-006
  Scenario: Registration rejects a plaintext email without @ symbol
    When I fill in the registration email as "notanemail"
    And I fill in the registration password as "Pass@1234"
    And I tab away from the email field
    Then I should see an inline email validation error

  @bug @BUG-006
  Scenario Outline: Registration rejects various invalid email formats
    When I fill in the registration email as "<invalid_email>"
    And I fill in the registration password as "Pass@1234"
    And I tab away from the email field
    Then I should see an inline email validation error

    Examples:
      | invalid_email       |
      | plaintext           |
      | missing@domain      |
      | @nodomain.com       |
      | double@@at.com      |

  # ── Post-Registration UX ──────────────────────────────────
  # BUG-010: After registration, URL stays at /register with no success feedback.

  @bug @BUG-010
  Scenario: User sees a success confirmation page after registration
    When I fill in the first name as "Success"
    And I fill in the last name as "Tester"
    And I select date of birth "1990-03-10"
    And I select gender "Female"
    And I fill in the registration email as a unique test email
    And I fill in the registration password as "SecurePass@123"
    And I click the register button
    Then I should be redirected away from the registration page
    And I should see a success message or confirmation screen

  # ── Accessibility / Code Quality ─────────────────────────
  # BUG-008: All form inputs have no `name` attributes.

  @bug @BUG-008
  Scenario: All registration form inputs should have name attributes
    Then all registration form inputs should have a name attribute
