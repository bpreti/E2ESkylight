// Log In page: a web page that opens inside the app after tapping "Sign in".
import { appears, disappears } from '../helpers/wait.js';

// Some names are shared on this page ("Password" is both a label and the field,
// "Log In" is both the heading and the button), so those locators also check the type.
const SEL = {
  emailField: '~Email address',
  passwordField: '-ios predicate string:type == "XCUIElementTypeSecureTextField" AND name == "Password"',
  logInButton: '-ios predicate string:type == "XCUIElementTypeButton" AND name == "Log In"',
  // Password-manager "Fill Password" sheet. Its × is named "xmark".
  // (Not "~Close": that's this page's Cancel button.)
  passwordManagerClose: '~xmark',
  // "Check Your Email" page: shown after Log In when the account has two-step
  // (email code) verification on. Tests can't read the email, so they stop here.
  verificationHeading: '-ios predicate string:name == "Check Your Email" OR label == "Check Your Email"',
};

class LoginPage {
  get emailField() { return $(SEL.emailField); }
  get passwordField() { return $(SEL.passwordField); }
  get logInButton() { return $(SEL.logInButton); }

  /** Close the password-manager sheet if it slides up (it can take a second or two). */
  async closePasswordManagerSheetIfShown() {
    const close = $(SEL.passwordManagerClose);
    if (await appears(close, 5000)) {
      await close.click();
      await disappears(SEL.passwordManagerClose, 5000);
    }
  }

  /**
   * Type the email and password.
   *
   * Order matters: password FIRST, email LAST. While the email field is focused,
   * Safari shows a contact-AutoFill bubble (another saved email) on top of the
   * password field, and tapping there would overwrite the email. Typing the email
   * last means the only tap afterwards is the Log In button, below the bubble.
   */
  async enterCredentials(email, password) {
    await this.passwordField.click();
    await this.passwordField.addValue(password);
    await this.emailField.click();
    await this.emailField.addValue(email);
  }

  /**
   * What's actually in the email field. getAttribute('value') returns null for
   * this web field, so this reads it from the page source instead.
   */
  async emailFieldValue() {
    const source = await browser.getPageSource();
    const field = source.match(/<XCUIElementTypeTextField[^>]*name="Email address"[^>]*>/)?.[0] ?? '';
    return field.match(/ value="([^"]*)"/)?.[1];
  }

  /** true if the "Check Your Email" verification-code page shows up within `timeout` ms. */
  async askedForEmailCode(timeout = 3000) {
    return appears($(SEL.verificationHeading), timeout);
  }

  async submit() {
    await this.logInButton.click();
  }

  /** true once the whole Log In form is gone (within `timeout` ms). */
  async isGone(timeout = 30000) {
    const start = Date.now();
    for (const selector of [SEL.emailField, SEL.passwordField, SEL.logInButton]) {
      const left = Math.max(timeout - (Date.now() - start), 1000);
      if (!(await disappears(selector, left))) return false;
    }
    return true;
  }
}

export const EMAIL_CODE_MESSAGE =
  'Login stopped at "Check Your Email": this account has two-step verification on. ' +
  'Turn it off for this test user on staging, then rerun.';

export default new LoginPage();
