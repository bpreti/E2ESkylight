// Home screen: what you see after logging in.
//
// The iOS ids look like React Native testIDs, which Android usually exposes as
// resource-id. Unverified on Android: see test/helpers/platform.js.
import { selectors, android } from '../helpers/platform.js';

const sel = selectors({
  ios: {
    accountSettingsButton: '~account-settings',
    mealsIcon: '~home-feature-meals',
    rewardsIcon: '~home-feature-rewards',
    recipesIcon: '~home-feature-recipes',
  },
  android: {
    accountSettingsButton: android.id('account-settings'),
    mealsIcon: android.id('home-feature-meals'),
    rewardsIcon: android.id('home-feature-rewards'),
    recipesIcon: android.id('home-feature-recipes'),
  },
});

class HomePage {
  /** Icon at the top right. Only shown when logged in. */
  get accountSettingsButton() { return $(sel('accountSettingsButton')); }

  /** Feature icons. Subscription-only ones (Meals, Rewards, ...) show a "+" badge. */
  get mealsIcon() { return $(sel('mealsIcon')); }
  get rewardsIcon() { return $(sel('rewardsIcon')); }
  get recipesIcon() { return $(sel('recipesIcon')); }
}

export default new HomePage();
