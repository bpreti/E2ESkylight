// Welcome screen: the first screen when logged out.
//
// Locator tip: "~name" finds an element by its accessibility id, which is the
// "name" Appium Inspector shows when you click an element.
// Android locators are unverified: see test/helpers/platform.js.
import { selectors, android } from '../helpers/platform.js';

const sel = selectors({
  ios: {
    heading: '~Welcome to Skylight',
    signInButton: '~Sign in',
    createAccountButton: '~Create account',
  },
  android: {
    heading: android.text('Welcome to Skylight'),
    signInButton: android.text('Sign in'),
    createAccountButton: android.text('Create account'),
  },
});

class WelcomePage {
  get heading() { return $(sel('heading')); }
  get signInButton() { return $(sel('signInButton')); }
  get createAccountButton() { return $(sel('createAccountButton')); }

  /** Selectors used to check the welcome screen is NOT showing. */
  get selectors() { return ['heading', 'signInButton', 'createAccountButton'].map(sel); }
}

export default new WelcomePage();
