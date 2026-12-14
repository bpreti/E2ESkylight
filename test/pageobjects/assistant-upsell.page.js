// Skylight Assistant upsell: shows up SOMETIMES after login for non-paying accounts.
// NEVER tap "Try for free": the tests only close this screen.
// Android locators are unverified: see test/helpers/platform.js.
import { appears, disappears } from '../helpers/wait.js';
import { selectors, android } from '../helpers/platform.js';

const P = '-ios predicate string:';
const sel = selectors({
  ios: {
    tryForFreeButton: `${P}type == "XCUIElementTypeButton" AND name == "Try for free"`,
    closeButton: `${P}type == "XCUIElementTypeButton" AND name == "close"`,
  },
  android: {
    tryForFreeButton: android.text('Try for free'),
    // "close" on iOS looks like an accessibilityLabel, which Android shows as content-desc.
    closeButton: android.desc('close'),
  },
});

class AssistantUpsellPage {
  get tryForFreeButton() { return $(sel('tryForFreeButton')); }
  get closeButton() { return $(sel('closeButton')); }

  /**
   * If the upsell shows up within `waitMs`, close it with × and wait for it to go.
   * Returns true if it was shown (and closed), false if it never appeared.
   */
  async closeIfShown(waitMs = 3000) {
    if (!(await appears(this.tryForFreeButton, waitMs))) return false;
    await this.closeButton.click();
    if (!(await disappears(sel('tryForFreeButton'), 10000))) {
      throw new Error('Assistant upsell did not close after tapping ×');
    }
    return true;
  }
}

export default new AssistantUpsellPage();
