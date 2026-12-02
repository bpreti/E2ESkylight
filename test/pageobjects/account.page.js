// Account settings, reached from the home screen's account-settings icon.
//
// That icon opens EITHER the "Account" page directly, OR (e.g. right after the
// Assistant upsell was closed) a "My Skylight" menu where Account is a row.
//
// CAREFUL: "Delete Skylight Account" is the row right below "Log Out". The
// locators match "Log Out" by exact name and type so it can never be tapped.
import { appears } from '../helpers/wait.js';

const SEL = {
  mySkylightHeading: '-ios predicate string:type == "XCUIElementTypeStaticText" AND name == "My Skylight"',
  mySkylightAccountRow: '-ios predicate string:type == "XCUIElementTypeOther" AND name == "Account"',
  logOutRow: '-ios predicate string:type == "XCUIElementTypeOther" AND name == "Log Out"',
  logOutConfirmButton: '-ios predicate string:type == "XCUIElementTypeButton" AND name == "Log Out"',
};

class AccountPage {
  get mySkylightHeading() { return $(SEL.mySkylightHeading); }
  get mySkylightAccountRow() { return $(SEL.mySkylightAccountRow); }
  get logOutRow() { return $(SEL.logOutRow); }
  get logOutConfirmButton() { return $(SEL.logOutConfirmButton); }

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
      await browser.execute('mobile: scroll', { direction: 'down' });
    }
    if (!(await this.logOutRow.isDisplayed())) throw new Error('Log Out row not found on the Account page');
    await this.logOutRow.click();
    if (!(await appears(this.logOutConfirmButton, 10000))) throw new Error('"Log Out?" confirmation did not appear');
    await this.logOutConfirmButton.click();
  }
}

export default new AccountPage();
