// Meals is a Plus (subscription) feature: on a free account, tapping it must show
// the Plus paywall with correct, consistent pricing and a way to restore a purchase,
// and Subscribe must lead to a Stripe checkout for the same price, with Skylight's
// Terms of Service and Privacy Policy.
//
// The test never pays: it never ticks the "I agree" box or taps Apple Pay / "Pay
// another way", and it stops if checkout is not in Stripe's Sandbox (test) mode.
// It leaves checkout with Cancel and closes the paywall.
// Run just this file with:  npm run test:paywall
import HomePage from '../pageobjects/home.page.js';
import PlusPaywall from '../pageobjects/plus-paywall.page.js';
import StripeCheckout from '../pageobjects/stripe-checkout.page.js';
import { logOutIfLoggedIn, logIn } from '../helpers/app.js';
import { waitForSystemPrompt, tapSystemPromptButton } from '../helpers/system-prompt.js';
import { testAccount } from '../helpers/test-account.js';
import { isAndroid } from '../helpers/platform.js';

// Steps that only run on iOS for now. On Android they show as "pending":
//   - reading prices relies on how iOS names the plan cards
//   - Subscribe -> Stripe checkout relies on an iOS system prompt and Safari;
//     the Android purchase flow (Stripe in a Custom Tab, or Google Play Billing)
//     hasn't been checked yet.
const itIOS = isAndroid() ? it.skip : it;

// The prices we expect (US). If pricing changes ON PURPOSE, update
// these. If they change by accident, this test should catch it.
const EXPECTED = {
  monthly: 7.99,
  yearly: 79,
};

describe('Meals paywall (free account)', () => {
  // Setup: start logged out, then log in. login.spec.js tests the login itself.
  before(async () => {
    if (!(await logOutIfLoggedIn())) throw new Error('Setup: could not get to the welcome screen');
    await logIn(testAccount);
    await expect(HomePage.mealsIcon).toBeDisplayed();
  });

  it('tapping Meals shows the Plus paywall, opened on the Meals slide', async () => {
    await HomePage.mealsIcon.click();
    await expect(PlusPaywall.subscribeButton).toBeDisplayed();
    // Checked first: the heading carousel rotates on its own after a few seconds.
    await expect(PlusPaywall.mealsHeading).toBeDisplayed({ wait: 2000 });
    await expect(PlusPaywall.plusColumn).toBeDisplayed();
    await expect(PlusPaywall.mealsAndRecipesRow).toBeDisplayed();
    await expect(PlusPaywall.closeButton).toBeDisplayed();
  });

  itIOS('offers the expected Yearly and Monthly prices', async () => {
    const prices = await PlusPaywall.readPrices();
    expect(prices.monthly.price).toBe(EXPECTED.monthly);
    expect(prices.yearly.price).toBe(EXPECTED.yearly);
    expect(prices.yearly.mostPopular).toBe(true);
  });

  itIOS('shows prices that add up (crossed-out price, % saved, per-week claim)', async () => {
    const { yearly, monthly, weeklyLessThan } = await PlusPaywall.readPrices();

    // The crossed-out yearly price is 12 months at the monthly price.
    expect(yearly.regular).toBeCloseTo(monthly.price * 12, 2);

    // "Save N%" matches the real discount, rounded to a whole percent.
    const actualSaving = Math.round((1 - yearly.price / yearly.regular) * 100);
    expect(yearly.savePercent).toBe(actualSaving);

    // "Less than $X/week" is true for the yearly price.
    expect(yearly.price / 52).toBeLessThan(weeklyLessThan);
  });

  it('shows the plans, a way to restore a purchase, and an enabled Subscribe button', async () => {
    await PlusPaywall.scrollToPlans();
    await expect(PlusPaywall.yearlyPlan).toBeDisplayed();
    await expect(PlusPaywall.monthlyPlan).toBeDisplayed();
    await expect(PlusPaywall.restoreButton).toBeDisplayed();
    await expect(PlusPaywall.restoreButton).toBeEnabled();
    // Subscribe stays pinned at the bottom. It must be tappable, but is NOT tapped.
    await expect(PlusPaywall.subscribeButton).toBeDisplayed();
    await expect(PlusPaywall.subscribeButton).toBeEnabled();
  });

  // ----- Subscribe -> Stripe checkout -----
  // Yearly is the plan selected by default, so checkout should be for the yearly price.

  itIOS('tapping Subscribe asks to open Stripe checkout', async () => {
    await PlusPaywall.subscribeButton.click();
    const prompt = await waitForSystemPrompt(15000);
    expect(prompt).not.toBeNull();
    // Only ever allow the prompt we expect: Stripe's checkout site.
    expect(prompt.text).toContain('checkout.stripe.com');
    expect(prompt.buttons).toEqual(['Cancel', 'Continue']);
  });

  itIOS('Continue opens Stripe checkout in Sandbox (test) mode', async () => {
    await tapSystemPromptButton('Continue');
    await expect(StripeCheckout.amount).toBeDisplayed({ wait: 30000 });
    expect(await StripeCheckout.site()).toBe('checkout.stripe.com');
    // Safety check: staging must use Stripe's test mode. If this fails, nothing
    // after it runs (bail), and the test never pays either way.
    await expect(StripeCheckout.sandboxBadge).toBeDisplayed();
  });

  itIOS('checkout charges the yearly price shown on the paywall', async () => {
    const checkoutPrice = await StripeCheckout.price();
    expect(checkoutPrice).toBe(EXPECTED.yearly);
    await expect(StripeCheckout.billingPeriod).toHaveAttribute('name', 'per year');
    await expect(StripeCheckout.productTitle).toBeDisplayed();
  });

  itIOS("checkout shows Skylight's Terms of Service and Privacy Policy", async () => {
    await expect(StripeCheckout.termsOfServiceLink).toBeDisplayed();
    await expect(StripeCheckout.privacyPolicyLink).toBeDisplayed();
    // The "I agree" box is shown and starts unticked. The test never ticks it.
    await expect(StripeCheckout.agreeCheckbox).toBeDisplayed();
    await expect(StripeCheckout.agreeCheckbox).toHaveAttribute('value', '0');
  });

  itIOS('cancelling checkout returns to the paywall', async () => {
    expect(await StripeCheckout.cancel()).toBe(true);
    await expect(PlusPaywall.subscribeButton).toBeDisplayed();
  });

  it('closing the paywall returns to the home screen', async () => {
    expect(await PlusPaywall.close()).toBe(true);
    await expect(HomePage.mealsIcon).toBeDisplayed();
  });
});
