// Meals: the weekly meal planner a subscriber sees after tapping Meals on the
// home screen. (A free account gets the Plus paywall instead.)
//
// Read-only in the tests: they never tap "+" or a meal slot, so no meals are added.
// Android locators are unverified: see test/helpers/platform.js.
import { selectors, android, isAndroid } from '../helpers/platform.js';

const P = '-ios predicate string:';
const sel = selectors({
  ios: {
    backButton: '~header-back',
    todayButton: `${P}type == "XCUIElementTypeButton" AND name == "Today"`,
    filterButton: `${P}type == "XCUIElementTypeOther" AND name == "Filter"`,
    recipesButton: `${P}type == "XCUIElementTypeOther" AND name == "Recipes"`,
  },
  android: {
    backButton: android.id('header-back'),
    todayButton: android.text('Today'),
    filterButton: android.text('Filter'),
    recipesButton: android.text('Recipes'),
  },
});

class MealsPage {
  get backButton() { return $(sel('backButton')); }
  get todayButton() { return $(sel('todayButton')); }
  get filterButton() { return $(sel('filterButton')); }
  get recipesButton() { return $(sel('recipesButton')); }

  /**
   * A meal section's heading on screen, e.g. "Breakfast". The planner is a long
   * list of days and also holds off-screen days, so on iOS this only matches
   * visible ones. (UiAutomator2 only reports on-screen elements anyway.)
   */
  mealSection(name) {
    if (isAndroid()) return $(android.text(name));
    return $(`${P}type == "XCUIElementTypeStaticText" AND name == ${JSON.stringify(name)} AND visible == 1`);
  }
}

export const MEAL_SECTIONS = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

export default new MealsPage();
