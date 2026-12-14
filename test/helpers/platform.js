// Which platform this run targets, and helpers for writing locators per platform.
//
// PLATFORM=ios (default) or PLATFORM=android. wdio.conf.js reads the same variable
// to pick the capabilities, so the tests and the Appium session always agree.
//
// ANDROID STATUS: the Android locators in the page objects have NOT been checked
// against the Android build yet. They follow how React Native usually exposes
// elements on Android (visible text -> text, testID -> resource-id,
// accessibilityLabel -> content-desc). Confirm each one in Appium Inspector
// (inspector-capabilities.android.json) before relying on a run.

export const PLATFORM = (process.env.PLATFORM || 'ios').toLowerCase();
if (!['ios', 'android'].includes(PLATFORM)) {
  throw new Error(`PLATFORM must be "ios" or "android", not "${PLATFORM}"`);
}

export const isAndroid = () => PLATFORM === 'android';
export const isIOS = () => PLATFORM === 'ios';

/** The app's id: iOS bundle id or Android package name. */
export const appId = () =>
  isAndroid() ? process.env.ANDROID_APP_ID : 'com.skylightframe.mobile.staging';

/**
 * Build a lookup for one screen's locators:
 *   const sel = selectors({ ios: { logInButton: '...' }, android: { logInButton: '...' } });
 *   $(sel('logInButton'))
 * Fails loudly if a locator hasn't been written for the current platform yet.
 */
export const selectors = (byPlatform) => (key) => {
  const selector = byPlatform[PLATFORM]?.[key];
  if (!selector) throw new Error(`No ${PLATFORM} locator for "${key}" yet`);
  return selector;
};

/** Scroll the current screen down by about one screen. */
export async function scrollDown() {
  if (!isAndroid()) {
    await browser.execute('mobile: scroll', { direction: 'down' });
    return;
  }
  // UiAutomator2 has no "mobile: scroll"; scroll the middle of the screen instead,
  // keeping clear of the status bar and the bottom navigation.
  const { width, height } = await browser.getWindowSize();
  await browser.execute('mobile: scrollGesture', {
    left: Math.round(width * 0.1),
    top: Math.round(height * 0.2),
    width: Math.round(width * 0.8),
    height: Math.round(height * 0.6),
    direction: 'down',
    percent: 0.75,
  });
}

// ----- Android (UiAutomator2) locator builders -----
const q = JSON.stringify; // safe quoting for the values below
const ui = (expr) => `android=new UiSelector().${expr}`;

export const android = {
  /** Exact visible text. */
  text: (t) => ui(`text(${q(t)})`),
  /** Visible text starting with `t`. */
  textStarts: (t) => ui(`textStartsWith(${q(t)})`),
  /** Exact content-desc (React Native accessibilityLabel). */
  desc: (d) => ui(`description(${q(d)})`),
  /** resource-id (React Native testID). */
  id: (id) => ui(`resourceId(${q(id)})`),
  /** Exact text on an element of a given Android class, e.g. "android.widget.Button". */
  classText: (cls, t) => ui(`className(${q(cls)}).text(${q(t)})`),
  /** Regex on text, e.g. "(?i)log out". */
  textMatches: (re) => ui(`textMatches(${q(re)})`),
};
