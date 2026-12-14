// Stripe checkout: a web page (checkout.stripe.com) that opens inside the app
// after tapping Subscribe on the Plus paywall and allowing the iOS sign-in prompt.
//
// NEVER touched by the tests:
//   the "I agree to Skylight's Terms..." checkbox
//   the pay button (Apple Pay; its name is "Agree to the terms to complete your transaction.")
//   "Pay another way"
// The tests only read the page, then leave with Cancel. On staging, Stripe runs
// in Sandbox (test) mode, which the tests check before anything else.
//
// iOS ONLY for now: the Android purchase flow hasn't been checked yet, so the
// steps that use this page are skipped on Android (see meals-paywall.spec.js).
import { disappears } from '../helpers/wait.js';

const P = '-ios predicate string:';
const SEL = {
  // In-app browser bar
  addressBar: `${P}type == "XCUIElementTypeButton" AND name == "URL"`,
  cancelButton: `${P}type == "XCUIElementTypeButton" AND name == "Close" AND label == "Cancel"`,
  // Page content
  sandboxBadge: `${P}type == "XCUIElementTypeStaticText" AND name == "Sandbox"`,
  productTitle: `${P}type == "XCUIElementTypeStaticText" AND name BEGINSWITH "Subscribe to "`,
  amount: `${P}type == "XCUIElementTypeStaticText" AND name BEGINSWITH "$"`, // e.g. "$79.00"
  billingPeriod: `${P}type == "XCUIElementTypeStaticText" AND name BEGINSWITH "per "`,
  agreeCheckbox: `${P}type == "XCUIElementTypeSwitch" AND name BEGINSWITH "I agree to Skylight"`,
  termsOfServiceLink: `${P}type == "XCUIElementTypeLink" AND name == "Terms of Service"`,
  privacyPolicyLink: `${P}type == "XCUIElementTypeLink" AND name == "Privacy Policy"`,
};

class StripeCheckoutPage {
  get addressBar() { return $(SEL.addressBar); }
  get cancelButton() { return $(SEL.cancelButton); }
  get sandboxBadge() { return $(SEL.sandboxBadge); }
  get productTitle() { return $(SEL.productTitle); }
  get amount() { return $(SEL.amount); }
  get billingPeriod() { return $(SEL.billingPeriod); }
  get agreeCheckbox() { return $(SEL.agreeCheckbox); }
  get termsOfServiceLink() { return $(SEL.termsOfServiceLink); }
  get privacyPolicyLink() { return $(SEL.privacyPolicyLink); }

  /** The site in the address bar, e.g. "checkout.stripe.com". */
  async site() {
    const value = await this.addressBar.getAttribute('value');
    return value.replace(/[‎‏]/g, '').trim(); // strip invisible direction marks
  }

  /** The amount to be charged as a number, e.g. "$79.00" -> 79. */
  async price() {
    return Number((await this.amount.getAttribute('name')).replace(/[$,]/g, ''));
  }

  /** Leave checkout with the browser's Cancel (×). Returns true once checkout is gone. */
  async cancel() {
    await this.cancelButton.click();
    return disappears(SEL.sandboxBadge, 10000);
  }
}

export default new StripeCheckoutPage();
