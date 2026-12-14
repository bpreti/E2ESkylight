// Account settings, reached from the home screen's account-settings icon.
//
// That icon opens EITHER the "Account" page directly, OR (e.g. right after the
// Assistant upsell was closed) a "My Skylight" menu where Account is a row.
//
// CAREFUL: "Delete Skylight Account" is the row right below "Log Out". The
// locators match "Log Out" by exact name so it can never be tapped.
// Android locators are unverified: see test/helpers/platform.js.
import { appears } from '../helpers/wait.js';
import { selectors, android, scrollDown } from '../helpers/platform.js';

const P = '-ios predicate string:';
const sel = selectors({
  ios: {
    mySkylightHeading: `${P}type == "XCUIElementTypeStaticText" AND name == "My Skylight"`,
    mySkylightAccountRow: `${P}type == "XCUIElementTypeOther" AND name == "Account"`,
    logOutRow: `${P}type == "XCUIElementTypeOther" AND name == "Log Out"`,
    logOutConfirmButton: `${P}type == "XCUIElementTypeButton" AND name == "Log Out"`,
  },
  android: {
    mySkylightHeading: android.text('My Skylight'),
    mySkylightAccountRow: android.text('Account'),
    logOutRow: android.text('Log Out'),
    // The confirm button of a native Android dialog ("android:id/button1" is the
    // positive button). It must also read "Log Out", so a different dialog's
    // positive button can never be tapped by mistake.
    logOutConfirmButton:
      'android=new UiSelector().resourceId("android:id/button1").textMatches("(?i)log out")',
  },
});

class AccountPage {
  get mySkylightHeading() { return $(sel('mySkylightHeading')); }
  get mySkylightAccountRow() { return $(sel('mySkylightAccountRow')); }
  get logOutRow() { return $(sel('logOutRow')); }
  get logOutConfirmButton() { return $(sel('logOutConfirmButton')); }

  /** After tapping account-settings: get to the Account page from either screen. */
  async openAccountPage() {
    await browser.waitUntil(async () =>
      (await this.logOutRow.isDisplayed()) || (await this.mySkylightHeading.isDisplayed()),
    { timeout: 10000, interval: 500 }).catch(() => {});
    if (await this.mySkylightHeading.isDisplayed()) {
      await this.mySkylightAccountRow.click();
    }
  }

  /** On the Account page: tap Log Out (scrolling down if needed) and confirm. */
  async logOut() {
    for (let i = 0; i < 3 && !(await appears(this.logOutRow, 3000)); i++) {
      await scrollDown();
    }
    if (!(await this.logOutRow.isDisplayed())) throw new Error('Log Out row not found on the Account page');
    await this.logOutRow.click();
    if (!(await appears(this.logOutConfirmButton, 10000))) throw new Error('"Log Out?" confirmation did not appear');
    await this.logOutConfirmButton.click();
  }
}

export default new AccountPage();
