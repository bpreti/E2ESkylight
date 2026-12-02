// WebdriverIO test runner configuration.
// Run all tests with:  npm test   (see README.md for the environment variables)
//
// Appium itself is NOT started here: run `appium` in its own terminal first.
import { mkdirSync } from 'node:fs';
import { logOutIfLoggedIn } from './test/helpers/app.js';

const { TEAM_ID, DEVICE_UDID, KEEP_LOGGED_IN } = process.env;

// Stop straight away if the phone settings are missing. (Checked here, not in a
// hook: WebdriverIO only logs errors thrown in onPrepare and carries on.)
// Each spec checks its own account variables (see test/helpers/test-account.js).
const missing = ['TEAM_ID', 'DEVICE_UDID'].filter((name) => !process.env[name]);
if (missing.length) {
  throw new Error(`Set these environment variables first: ${missing.join(', ')} (see README.md)`);
}

export const config = {
  runner: 'local',

  // Where Appium is listening.
  hostname: '127.0.0.1',
  port: 4723,
  path: '/',

  // Test files. Each spec file gets its own fresh Appium session.
  specs: ['./test/specs/**/*.spec.js'],
  maxInstances: 1, // one iPhone, so one test file at a time

  capabilities: [{
    platformName: 'iOS',
    'appium:automationName': 'XCUITest',
    'appium:udid': DEVICE_UDID, // the iPhone to test on (see README.md)
    'appium:bundleId': 'com.skylightframe.mobile.staging', // Skylight Staging app
    // Signing for WebDriverAgent, the helper app Appium installs on the phone:
    'appium:xcodeOrgId': TEAM_ID,
    'appium:xcodeSigningId': 'Apple Development',
    'appium:updatedWDABundleId': `com.${(TEAM_ID ?? '').toLowerCase()}.WebDriverAgentRunner`,
    'appium:wdaLaunchTimeout': 120000,
    'appium:newCommandTimeout': 240,
  }],

  // WebdriverIO 10 "strict mode" errors when a locator matches more than one element.
  // This app often has a text and its container with the same name (e.g. "Welcome to
  // Skylight"), so use the first match instead, like WebdriverIO 9 did.
  strictSelectors: false,

  logLevel: 'warn',
  waitforTimeout: 15000, // default wait for waitForDisplayed() and expect(...) matchers
  connectionRetryTimeout: 180000, // starting a session can be slow (WebDriverAgent build)
  connectionRetryCount: 1,

  framework: 'mocha',
  mochaOpts: {
    ui: 'bdd',
    timeout: 120000, // max time for one it(...) step
    bail: true, // steps build on each other: stop a spec file at its first failure
  },
  reporters: ['spec'],

  // ----- Hooks -----

  // Before anything runs: make a folder for failure screenshots.
  onPrepare() {
    mkdirSync('./screenshots', { recursive: true });
  },

  // After each step: save a screenshot if it failed.
  async afterTest(test, context, { passed }) {
    if (!passed) {
      const name = `${test.parent} - ${test.title}`.replace(/[^\w -]+/g, '_');
      await browser.saveScreenshot(`./screenshots/${name}.png`).catch(() => {});
    }
  },

  // After each spec file: log out so the next one starts clean.
  // Set KEEP_LOGGED_IN=1 to skip this, e.g. to look around in Appium Inspector afterwards.
  async after() {
    if (KEEP_LOGGED_IN) {
      console.warn('KEEP_LOGGED_IN is set: leaving the app logged in');
      return;
    }
    const loggedOut = await logOutIfLoggedIn().catch(() => false);
    if (!loggedOut) console.warn('Cleanup: could not confirm the app was logged out');
  },
};
