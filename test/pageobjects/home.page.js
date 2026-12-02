// Home screen: what you see after logging in.
class HomePage {
  /** Icon at the top right. Only shown when logged in. */
  get accountSettingsButton() { return $('~account-settings'); }

  /** Feature icons. Subscription-only ones (Meals, Rewards, ...) show a "+" badge. */
  get mealsIcon() { return $('~home-feature-meals'); }
  get rewardsIcon() { return $('~home-feature-rewards'); }
  get recipesIcon() { return $('~home-feature-recipes'); }
}

export default new HomePage();
