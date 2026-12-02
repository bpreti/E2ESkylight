// Plus subscription paywall: shown when tapping a subscription-only feature.
//
// NEVER tapped by the tests:
//   "Subscribe"            would start a purchase
//   the Yearly / Monthly plan options
//   "Already subscribed?"  restores purchases (can prompt for an Apple ID)
// The tests only check these are shown, then close the paywall with ×.
import { disappears, staysAbsent } from '../helpers/wait.js';

const P = '-ios predicate string:';
const SEL = {
  subscribeButton: `${P}type == "XCUIElementTypeButton" AND name == "Subscribe"`,
  closeButton: `${P}type == "XCUIElementTypeButton" AND name == "close"`,
  plusColumn: `${P}type == "XCUIElementTypeStaticText" AND name == "Plus"`,
  // Plan options. Their name holds all the text on the card, e.g.
  //   "Yearly, $95.88, $79, Save 18%, Most popular"   and   "Monthly, $7.99"
  yearlyPlan: `${P}type == "XCUIElementTypeOther" AND name BEGINSWITH "Yearly, "`,
  monthlyPlan: `${P}type == "XCUIElementTypeOther" AND name BEGINSWITH "Monthly, "`,
  weeklyPriceLine: `${P}type == "XCUIElementTypeStaticText" AND name BEGINSWITH "Less than $"`,
  restoreButton: `${P}type == "XCUIElementTypeButton" AND name == "Already subscribed?"`,
};

// "$1,234.56" -> 1234.56
const money = (text) => Number(text.replace(/[$,]/g, ''));

class PlusPaywallPage {
  get subscribeButton() { return $(SEL.subscribeButton); }
  get closeButton() { return $(SEL.closeButton); }
  get plusColumn() { return $(SEL.plusColumn); }
  get yearlyPlan() { return $(SEL.yearlyPlan); }
  get monthlyPlan() { return $(SEL.monthlyPlan); }
  get weeklyPriceLine() { return $(SEL.weeklyPriceLine); }
  get restoreButton() { return $(SEL.restoreButton); }

  // Rows of the Free vs Plus comparison.
  get mealsAndRecipesRow() { return $('~Meals & Recipes'); }

  // The heading is a carousel that ROTATES BY ITSELF every few seconds. Tapping
  // Meals opens it on the Meals slide, so check this right after the paywall opens.
  get mealsHeading() { return $("~Plan the week's meals in 5 minutes"); }

  /**
   * Read the prices shown on the paywall as numbers, e.g.
   *   { yearly: { regular: 95.88, price: 79, savePercent: 18, mostPopular: true },
   *     monthly: { price: 7.99 }, weeklyLessThan: 1.6 }
   */
  async readPrices() {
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
    await browser.execute('mobile: scroll', { direction: 'down' });
  }

  /** Close with × and wait until the paywall is gone. Returns true if it closed. */
  async close() {
    await this.closeButton.click();
    return disappears(SEL.subscribeButton, 10000);
  }

  /**
   * true if no part of the paywall (Subscribe, plans, restore) shows up during
   * the next `ms` ms. Used to prove a subscriber is NOT shown the paywall.
   */
  async staysAway(ms = 8000) {
    const anyPaywallPart = `${P}(${[SEL.subscribeButton, SEL.yearlyPlan, SEL.restoreButton]
      .map((s) => s.slice(P.length)).join(') OR (')})`;
    return staysAbsent(anyPaywallPart, ms);
  }
}

export default new PlusPaywallPage();
