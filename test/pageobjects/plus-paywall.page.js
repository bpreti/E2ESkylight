// Plus subscription paywall: shown when tapping a subscription-only feature.
//
// NEVER tapped by the tests:
//   "Subscribe"            would start a purchase
//   the Yearly / Monthly plan options
//   "Already subscribed?"  restores purchases (can prompt for an Apple ID)
// The tests only check these are shown, then close the paywall with ×.
//
// Android locators are unverified: see test/helpers/platform.js. readPrices() is
// iOS-only for now, because it relies on iOS merging each plan card's text into
// one accessibility name; how Android exposes those cards still has to be checked.
import { disappears, staysAbsent } from '../helpers/wait.js';
import { selectors, android, isAndroid, scrollDown } from '../helpers/platform.js';

const P = '-ios predicate string:';
const sel = selectors({
  ios: {
    subscribeButton: `${P}type == "XCUIElementTypeButton" AND name == "Subscribe"`,
    closeButton: `${P}type == "XCUIElementTypeButton" AND name == "close"`,
    plusColumn: `${P}type == "XCUIElementTypeStaticText" AND name == "Plus"`,
    // Plan options. Their name holds all the text on the card, e.g.
    //   "Yearly, $95.88, $79, Save 18%, Most popular"   and   "Monthly, $7.99"
    yearlyPlan: `${P}type == "XCUIElementTypeOther" AND name BEGINSWITH "Yearly, "`,
    monthlyPlan: `${P}type == "XCUIElementTypeOther" AND name BEGINSWITH "Monthly, "`,
    weeklyPriceLine: `${P}type == "XCUIElementTypeStaticText" AND name BEGINSWITH "Less than $"`,
    restoreButton: `${P}type == "XCUIElementTypeButton" AND name == "Already subscribed?"`,
    mealsAndRecipesRow: '~Meals & Recipes',
    mealsHeading: "~Plan the week's meals in 5 minutes",
  },
  android: {
    subscribeButton: android.text('Subscribe'),
    closeButton: android.desc('close'),
    plusColumn: android.text('Plus'),
    yearlyPlan: android.textStarts('Yearly'),
    monthlyPlan: android.textStarts('Monthly'),
    weeklyPriceLine: android.textStarts('Less than $'),
    restoreButton: android.text('Already subscribed?'),
    mealsAndRecipesRow: android.text('Meals & Recipes'),
    mealsHeading: android.text("Plan the week's meals in 5 minutes"),
  },
});

// "$1,234.56" -> 1234.56
const money = (text) => Number(text.replace(/[$,]/g, ''));

class PlusPaywallPage {
  get subscribeButton() { return $(sel('subscribeButton')); }
  get closeButton() { return $(sel('closeButton')); }
  get plusColumn() { return $(sel('plusColumn')); }
  get yearlyPlan() { return $(sel('yearlyPlan')); }
  get monthlyPlan() { return $(sel('monthlyPlan')); }
  get weeklyPriceLine() { return $(sel('weeklyPriceLine')); }
  get restoreButton() { return $(sel('restoreButton')); }

  // Rows of the Free vs Plus comparison.
  get mealsAndRecipesRow() { return $(sel('mealsAndRecipesRow')); }

  // The heading is a carousel that ROTATES BY ITSELF every few seconds. Tapping
  // Meals opens it on the Meals slide, so check this right after the paywall opens.
  get mealsHeading() { return $(sel('mealsHeading')); }

  /**
   * Read the prices shown on the paywall as numbers, e.g.
   *   { yearly: { regular: 95.88, price: 79, savePercent: 18, mostPopular: true },
   *     monthly: { price: 7.99 }, weeklyLessThan: 1.6 }
   * iOS only for now (see the note at the top of this file).
   */
  async readPrices() {
    if (isAndroid()) throw new Error('readPrices() is not written for Android yet');
    const yearlyText = await this.yearlyPlan.getAttribute('name');
    const monthlyText = await this.monthlyPlan.getAttribute('name');
    const weeklyText = await this.weeklyPriceLine.getAttribute('name');

    const [, regular, price, save] =
      yearlyText.match(/^Yearly, (\$[\d,.]+), (\$[\d,.]+), Save (\d+)%/) ?? [];
    const [, monthly] = monthlyText.match(/^Monthly, (\$[\d,.]+)/) ?? [];
    const [, weekly] = weeklyText.match(/^Less than (\$[\d,.]+)\/week/) ?? [];
    if (!regular || !monthly || !weekly) {
      throw new Error(`Could not read prices from: "${yearlyText}" / "${monthlyText}" / "${weeklyText}"`);
    }
    return {
      yearly: {
        regular: money(regular),
        price: money(price),
        savePercent: Number(save),
        mostPopular: yearlyText.includes('Most popular'),
      },
      monthly: { price: money(monthly) },
      weeklyLessThan: money(weekly),
    };
  }

  /** Scroll down so the plans and "Already subscribed?" are on screen. */
  async scrollToPlans() {
    await scrollDown();
  }

  /** Close with × and wait until the paywall is gone. Returns true if it closed. */
  async close() {
    await this.closeButton.click();
    return disappears(sel('subscribeButton'), 10000);
  }

  /**
   * true if no part of the paywall (Subscribe, plans, restore) shows up during
   * the next `ms` ms. Used to prove a subscriber is NOT shown the paywall.
   */
  async staysAway(ms = 8000) {
    const parts = ['subscribeButton', 'yearlyPlan', 'restoreButton'].map(sel);
    if (isAndroid()) return staysAbsent(parts, ms);
    // iOS: one combined predicate, so each check is a single search.
    const anyPaywallPart = `${P}(${parts.map((s) => s.slice(P.length)).join(') OR (')})`;
    return staysAbsent(anyPaywallPart, ms);
  }
}

export default new PlusPaywallPage();
