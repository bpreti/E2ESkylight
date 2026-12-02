// Welcome screen: the first screen when logged out.
//
// Locator tip: "~name" finds an element by its accessibility id, which is the
// "name" Appium Inspector shows when you click an element.
class WelcomePage {
  get heading() { return $('~Welcome to Skylight'); }
  get signInButton() { return $('~Sign in'); }
  get createAccountButton() { return $('~Create account'); }

  /** Selectors used to check the welcome screen is NOT showing. */
  get selectors() { return ['~Welcome to Skylight', '~Sign in', '~Create account']; }
}

export default new WelcomePage();
