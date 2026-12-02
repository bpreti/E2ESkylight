// The other side of the paywall: an account WITH a subscription (Skylight
// Assistant) must open Meals directly, with no Plus paywall in the way.
// Run just this file with:  npm run test:subscriber
import HomePage from '../pageobjects/home.page.js';
import PlusPaywall from '../pageobjects/plus-paywall.page.js';
import MealsPage, { MEAL_SECTIONS } from '../pageobjects/meals.page.js';
import { logOutIfLoggedIn, logIn } from '../helpers/app.js';
import { subscriberAccount } from '../helpers/test-account.js';

describe('Meals (subscribed account)', () => {
  // Setup: start logged out, then log in as the subscriber.
  before(async () => {
    if (!(await logOutIfLoggedIn())) throw new Error('Setup: could not get to the welcome screen');
    await logIn(subscriberAccount);
    await expect(HomePage.mealsIcon).toBeDisplayed();
  });

  it('tapping Meals opens the meal planner', async () => {
    await HomePage.mealsIcon.click();
    await expect(MealsPage.todayButton).toBeDisplayed();
    await expect(MealsPage.filterButton).toBeDisplayed();
    await expect(MealsPage.recipesButton).toBeDisplayed();
  });

  it('shows the Breakfast, Lunch, Dinner and Snack sections', async () => {
    for (const meal of MEAL_SECTIONS) {
      await expect(MealsPage.mealSection(meal)).toBeDisplayed();
    }
  });

  it('does not show the Plus paywall', async () => {
    // Watch for 8 s: the paywall can take a moment to slide up.
    expect(await PlusPaywall.staysAway(8000)).toBe(true);
  });

  it('back returns to the home screen', async () => {
    await MealsPage.backButton.click();
    await expect(HomePage.mealsIcon).toBeDisplayed();
  });
});
