// Logging in to Skylight Staging, checked one step at a time.
// Run just this file with:  npm run test:login
import WelcomePage from '../pageobjects/welcome.page.js';
import LoginPage, { EMAIL_CODE_MESSAGE } from '../pageobjects/login.page.js';
import HomePage from '../pageobjects/home.page.js';
import AssistantUpsell from '../pageobjects/assistant-upsell.page.js';
import { logOutIfLoggedIn, waitForHomeOrUpsell } from '../helpers/app.js';
import { testAccount, requireAccount } from '../helpers/test-account.js';

describe('Login', () => {
  before(() => requireAccount(testAccount));

  it('starts logged out (logs out first if needed)', async () => {
    expect(await logOutIfLoggedIn()).toBe(true);
  });

  it('shows the welcome screen', async () => {
    await expect(WelcomePage.heading).toBeDisplayed();
    await expect(WelcomePage.signInButton).toBeDisplayed();
    await expect(WelcomePage.createAccountButton).toBeDisplayed();
  });

  it('tapping Sign in opens the Log In page', async () => {
    await WelcomePage.signInButton.click();
    await expect(LoginPage.emailField).toBeDisplayed({ wait: 20000 });
    await expect(LoginPage.passwordField).toBeDisplayed();
    await expect(LoginPage.logInButton).toBeDisplayed();
  });

  it('enters the test account email and password', async () => {
    await LoginPage.closePasswordManagerSheetIfShown();
    await LoginPage.enterCredentials(testAccount.email, testAccount.password);
    // The password isn't read back: secure fields only expose dots.
    expect(await LoginPage.emailFieldValue()).toBe(testAccount.email);
  });

  it('tapping Log In leaves the Log In page', async () => {
    await LoginPage.submit();
    expect(await LoginPage.isGone(30000)).toBe(true);
  });

  it('is not asked for an email verification code', async () => {
    // The "Check Your Email" page also replaces the Log In form, so check for it
    // here rather than let a later step fail with a confusing message.
    if (await LoginPage.askedForEmailCode(5000)) throw new Error(EMAIL_CODE_MESSAGE);
  });

  it('does not return to the welcome screen', async () => {
    await browser.pause(2000); // let the app settle after login
    await expect(WelcomePage.heading).not.toBeDisplayed();
    await expect(WelcomePage.signInButton).not.toBeDisplayed();
    await expect(WelcomePage.createAccountButton).not.toBeDisplayed();
  });

  it('closes the Skylight Assistant upsell if it appears', async () => {
    await waitForHomeOrUpsell();
    const shown = await AssistantUpsell.closeIfShown(5000);
    console.log(shown ? 'Assistant upsell appeared and was closed' : 'Assistant upsell did not appear');
  });

  it('lands on the logged-in home screen', async () => {
    await expect(HomePage.accountSettingsButton).toBeDisplayed();
    await expect(HomePage.mealsIcon).toBeDisplayed();
  });
});
