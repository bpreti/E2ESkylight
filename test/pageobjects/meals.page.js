// Meals: the weekly meal planner a subscriber sees after tapping Meals on the
// home screen. (A free account gets the Plus paywall instead.)
//
// Read-only in the tests: they never tap "+" or a meal slot, so no meals are added.
const P = '-ios predicate string:';
const SEL = {
  backButton: '~header-back',
  todayButton: `${P}type == "XCUIElementTypeButton" AND name == "Today"`,
  filterButton: `${P}type == "XCUIElementTypeOther" AND name == "Filter"`,
  recipesButton: `${P}type == "XCUIElementTypeOther" AND name == "Recipes"`,
};

class MealsPage {
  get backButton() { return $(SEL.backButton); }
  get todayButton() { return $(SEL.todayButton); }
  get filterButton() { return $(SEL.filterButton); }
  get recipesButton() { return $(SEL.recipesButton); }

  /**
   * A meal section's heading on screen, e.g. "Breakfast". The planner is a long
   * list of days and also holds off-screen days, so this only matches visible ones.
   */
  mealSection(name) {
    return $(`${P}type == "XCUIElementTypeStaticText" AND name == ${JSON.stringify(name)} AND visible == 1`);
  }
}

export const MEAL_SECTIONS = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

export default new MealsPage();
