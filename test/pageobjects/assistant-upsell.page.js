// Skylight Assistant upsell: shows up SOMETIMES after login for non-paying accounts.
// NEVER tap "Try for free": the tests only close this screen.
import { appears, disappears } from '../helpers/wait.js';

const SEL = {
  tryForFreeButton: '-ios predicate string:type == "XCUIElementTypeButton" AND name == "Try for free"',
  closeButton: '-ios predicate string:type == "XCUIElementTypeButton" AND name == "close"',
};

class AssistantUpsellPage {
  get tryForFreeButton() { return $(SEL.tryForFreeButton); }
  get closeButton() { return $(SEL.closeButton); }

  /**
   * If the upsell shows up within `waitMs`, close it with × and wait for it to go.
   * Returns true if it was shown (and closed), false if it never appeared.
   */
  async closeIfShown(waitMs = 3000) {
    if (!(await appears(this.tryForFreeButton, waitMs))) return false;
    await this.closeButton.click();
    if (!(await disappears(SEL.tryForFreeButton, 10000))) {
      throw new Error('Assistant upsell did not close after tapping ×');
    }
    return true;
  }
}

export default new AssistantUpsellPage();
