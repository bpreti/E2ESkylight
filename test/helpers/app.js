// Multi-screen flows that several tests need: restarting the app, logging out,
// and logging in. Each one strings page-object actions together.
import WelcomePage from '../pageobjects/welcome.page.js';
import LoginPage, { EMAIL_CODE_MESSAGE } from '../pageobjects/login.page.js';
import HomePage from '../pageobjects/home.page.js';
import AssistantUpsell from '../pageobjects/assistant-upsell.page.js';
import AccountPage from '../pageobjects/account.page.js';
import { appears } from './wait.js';
import { requireAccount } from './test-account.js';
import { isAndroid, appId } from './platform.js';

/** Close and reopen the app, so it starts on its first screen. */
export async function restartApp() {
  // Same commands on both platforms; only the name of the id argument differs.
  const id = isAndroid() ? { appId: appId() } : { bundleId: appId() };
  await browser.execute('mobile: terminateApp', id);
  await browser.execute('mobile: activateApp', id);
}

/**
 * Restart the app and log out if it's logged in.
 * Returns true once the welcome screen is showing.
 */
export async function logOutIfLoggedIn() {
  await restartApp();

  // Wait for whichever first screen appears: home or the Assistant upsell
  // (logged in), or welcome (logged out).
  await browser.waitUntil(async () =>
    (await HomePage.accountSettingsButton.isDisplayed()) ||
    (await AssistantUpsell.tryForFreeButton.isDisplayed()) ||
    (await WelcomePage.heading.isDisplayed()),
  { timeout: 20000, interval: 500 }).catch(() => {});

  await AssistantUpsell.closeIfShown(1000);

  if (await HomePage.accountSettingsButton.isDisplayed()) {
    await HomePage.accountSettingsButton.click();
    await AccountPage.openAccountPage();
    await AccountPage.logOut();
  }
  return appears(WelcomePage.heading, 20000);
}

/**
 * Log in from the welcome screen and get to the home screen, closing the
 * Assistant upsell if it pops up. For tests where logging in is just setup;
 * login.spec.js checks each of these steps on its own.
 */
export async function logIn(account) {
  requireAccount(account);
  const { email, password } = account;
  await WelcomePage.signInButton.click();
  await LoginPage.emailField.waitForDisplayed({ timeout: 20000 });
  await LoginPage.closePasswordManagerSheetIfShown();
  await LoginPage.enterCredentials(email, password);
  await LoginPage.submit();
  if (!(await LoginPage.isGone())) throw new Error('Still on the Log In page after logging in');
  if (await LoginPage.askedForEmailCode()) throw new Error(EMAIL_CODE_MESSAGE);
  await waitForHomeOrUpsell();
  await AssistantUpsell.closeIfShown(5000);
}

/** After login, wait until either the home screen or the Assistant upsell shows. */
export async function waitForHomeOrUpsell() {
  await browser.waitUntil(async () =>
    (await HomePage.accountSettingsButton.isDisplayed()) ||
    (await AssistantUpsell.tryForFreeButton.isDisplayed()),
  { timeout: 20000, interval: 500 }).catch(() => {});
}
