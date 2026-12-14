// Log In page: a web page that opens inside the app after tapping "Sign in".
// On Android it is expected to open in a Chrome Custom Tab, whose web fields
// show up as android.widget.EditText. Unverified: see test/helpers/platform.js.
import { appears, disappears } from '../helpers/wait.js';
import { selectors, android, isAndroid } from '../helpers/platform.js';

const P = '-ios predicate string:';

// Some names are shared on this page ("Password" is both a label and the field,
// "Log In" is both the heading and the button), so those locators also check the type.
const sel = selectors({
  ios: {
    emailField: '~Email address',
    passwordField: `${P}type == "XCUIElementTypeSecureTextField" AND name == "Password"`,
    logInButton: `${P}type == "XCUIElementTypeButton" AND name == "Log In"`,
    // Password-manager "Fill Password" sheet. Its × is named "xmark".
    // (Not "~Close": that's this page's Cancel button.)
    passwordManagerClose: '~xmark',
    // "Check Your Email" page: shown after Log In when the account has two-step
    // (email code) verification on. Tests can't read the email, so they stop here.
    verificationHeading: `${P}name == "Check Your Email" OR label == "Check Your Email"`,
  },
  android: {
    // The first text input on the page, and the one input marked as a password.
    emailField: 'android=new UiSelector().className("android.widget.EditText").instance(0)',
    passwordField: '//android.widget.EditText[@password="true"]',
    logInButton: android.classText('android.widget.Button', 'Log In'),
    // No passwordManagerClose: Android shows autofill as a dropdown, not a sheet.
    verificationHeading: android.text('Check Your Email'),
  },
});

class LoginPage {
  get emailField() { return $(sel('emailField')); }
  get passwordField() { return $(sel('passwordField')); }
  get logInButton() { return $(sel('logInButton')); }

  /** Close the password-manager sheet if it slides up (it can take a second or two). iOS only. */
  async closePasswordManagerSheetIfShown() {
    if (isAndroid()) return;
    const close = $(sel('passwordManagerClose'));
    if (await appears(close, 5000)) {
      await close.click();
      await disappears(sel('passwordManagerClose'), 5000);
    }
  }

  /**
   * Type the email and password.
   *
   * Order matters on iOS: password FIRST, email LAST. While the email field is
   * focused, Safari shows a contact-AutoFill bubble (another saved email) on top
   * of the password field, and tapping there would overwrite the email. Typing
   * the email last means the only tap afterwards is the Log In button, below the
   * bubble. The same order is harmless on Android.
   */
  async enterCredentials(email, password) {
    await this.passwordField.click();
    await this.passwordField.addValue(password);
    await this.emailField.click();
    await this.emailField.addValue(email);
  }

  /**
   * What's actually in the email field. On iOS getAttribute('value') returns null
   * for this web field, so this reads it from the page source instead.
   */
  async emailFieldValue() {
    if (isAndroid()) return this.emailField.getText();
    const source = await browser.getPageSource();
    const field = source.match(/<XCUIElementTypeTextField[^>]*name="Email address"[^>]*>/)?.[0] ?? '';
    return field.match(/ value="([^"]*)"/)?.[1];
  }

  /** true if the "Check Your Email" verification-code page shows up within `timeout` ms. */
  async askedForEmailCode(timeout = 3000) {
    return appears($(sel('verificationHeading')), timeout);
  }

  async submit() {
    await this.logInButton.click();
  }

  /** true once the whole Log In form is gone (within `timeout` ms). */
  async isGone(timeout = 30000) {
    const start = Date.now();
    for (const selector of ['emailField', 'passwordField', 'logInButton'].map(sel)) {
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
