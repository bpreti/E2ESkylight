# Skylight Staging: Appium iOS tests

Automated tests that drive the **Skylight Staging** app on a real iPhone, using
**Appium** (talks to the phone) and **WebdriverIO + Mocha** (runs the tests).

## What you need

| | |
|---|---|
| **Mac** | macOS with **Xcode** installed (open it once to accept the license and install components) |
| **Node.js** | version 20 or newer (`node -v`). Tested with Node 26. |
| **Appium** | Appium 3 or newer plus the XCUITest driver (installed in step 1 below). Tested with Appium 4.0.2 and XCUITest 13.8.5. |
| **iPhone** | connected by USB, with **Skylight Staging** installed and **Developer Mode** on (Settings → Privacy & Security → Developer Mode) |
| **Apple ID** | signed in to Xcode (Xcode → Settings → Accounts). A free Apple ID works. |
| **Test accounts** | a **free** staging account and, for the subscriber test, a staging account **with a Skylight Assistant subscription**. Both need a Skylight device added and **two-step verification turned off**. |

## One-time setup

1. **Install Appium and the iOS driver:**
   ```bash
   npm install -g appium
   ```
   ```bash
   appium driver install xcuitest
   ```
2. **Install the project's packages** (from this folder):
   ```bash
   npm install
   ```
3. **Find your Apple Team ID:** Xcode → Settings → Accounts → select your Apple ID →
   the Team ID is the 10-character code (for example `AB12CD34EF`).
4. **Find your iPhone's UDID** with the phone plugged in. It's the long ID next to
   the phone's name:
   ```bash
   xcrun xctrace list devices
   ```
5. **Set up the test phone** so pop-ups don't get in the way:
   - Settings → General → AutoFill & Passwords: turn off AutoFill and every password
     source (Passwords, 1Password, ...).
   - Settings → General → Keyboard: turn off Predictive Text.
6. **First run only:** Appium builds and installs **WebDriverAgent** (its helper
   app) on the phone, which takes a few minutes. If the run fails with
   `xcodebuild failed with code 65`, trust the developer certificate on the phone:
   Settings → General → VPN & Device Management → your Apple ID → Trust. Then run
   again. With a free Apple ID this can happen again later; see
   [Troubleshooting](#troubleshooting).

## Running the tests

1. Plug in the iPhone and **unlock it** (keep it unlocked while tests run).
2. Start Appium in its own terminal window and leave it running:
   ```bash
   appium
   ```
3. In a **second** terminal window, go to this folder and set your details. Replace
   the values in `<...>`:
   ```bash
   export TEAM_ID='<your Team ID>'
   ```
   ```bash
   export DEVICE_UDID='<your iPhone UDID>'
   ```
   ```bash
   export SKYLIGHT_EMAIL='<free test account email>'
   ```
4. Enter the free account's password. It's hidden as you type and isn't saved in
   your shell history (the command below is for zsh, the default Mac shell):
   ```bash
   read -s "SKYLIGHT_PASSWORD?Skylight password: " && export SKYLIGHT_PASSWORD
   ```
5. Run the login and paywall tests:
   ```bash
   npm run test:login
   ```
   ```bash
   npm run test:paywall
   ```
6. **Subscriber test** (optional): set the subscribed account in the same terminal, then run it:
   ```bash
   export SKYLIGHT_SUBSCRIBER_EMAIL='<subscribed test account email>'
   ```
   ```bash
   read -s "SKYLIGHT_SUBSCRIBER_PASSWORD?Subscriber password: " && export SKYLIGHT_SUBSCRIBER_PASSWORD
   ```
   ```bash
   npm run test:subscriber
   ```
   With both accounts set, `npm test` runs all three test files.

Each run prints every step with ✓ or ✖ and ends with a summary such as
`Spec Files: 1 passed, 1 total`. When a step fails, a screenshot of the phone is
saved in `screenshots/`.

| Command | Runs | Needs |
|---|---|---|
| `npm test` | every test file | both accounts |
| `npm run test:login` | only `login.spec.js` (9 steps) | free account |
| `npm run test:paywall` | only `meals-paywall.spec.js` (10 steps) | free account |
| `npm run test:subscriber` | only `subscriber-meals.spec.js` (4 steps) | subscribed account |

Settings come from environment variables, so no password or personal detail is
written in any file:

| Variable | What it is |
|---|---|
| `TEAM_ID` | Apple Team ID used to sign WebDriverAgent (Xcode → Settings → Accounts) |
| `DEVICE_UDID` | the iPhone to test on (`xcrun xctrace list devices`) |
| `SKYLIGHT_EMAIL` / `SKYLIGHT_PASSWORD` | the free staging test account (login and paywall tests) |
| `SKYLIGHT_SUBSCRIBER_EMAIL` / `SKYLIGHT_SUBSCRIBER_PASSWORD` | a staging account with a Skylight Assistant subscription (subscriber test) |
| `KEEP_LOGGED_IN=1` | optional: don't log out at the end (to explore in Appium Inspector) |

**What the tests never do:** pay. They stop at Stripe checkout and leave with
Cancel, and they stop if checkout isn't in Stripe's Sandbox (test) mode. Details are
under [Things this app does](#things-this-app-does-that-the-tests-work-around).

## Troubleshooting

| What you see | What to do |
|---|---|
| `xcodebuild failed with code 65` | Trust the developer certificate on the phone (Settings → General → VPN & Device Management). Also check that the phone is unlocked and `TEAM_ID` is right. |
| `Not authorized for performing UI testing actions` | Another test runner still controls the phone. Stop other Appium or xcodebuild runs (`pgrep -fl "xcodebuild.*WebDriverAgent"`), then rerun. |
| `ECONNREFUSED 127.0.0.1:4723` | Appium isn't running. Start it with `appium`. |
| Tests fail after the phone was unplugged | Make sure only **one** Appium is running: `lsof -nP -iTCP:4723 -sTCP:LISTEN` should show one line. Stop extras and restart Appium. |
| `Login stopped at "Check Your Email"` | Two-step verification is on for that test account. Turn it off on staging. |
| `Set these environment variables first: ...` | Set the variables it names (step 3 or 6 above) in the terminal you run the tests from. |
| A Face ID or password sheet appears at login | Turn off AutoFill & Passwords on the phone (one-time setup, step 5). |

To look at the app's screens and find element names, use **Appium Inspector** with
the settings in `inspector-capabilities.json` (fill in your UDID and Team ID).

## Android (not yet verified)

The same specs can target Android by setting `PLATFORM=android`. **This has not
been run against the Android build yet.** Every Android locator is a best guess
based on how React Native usually exposes elements, and each one needs to be
confirmed in Appium Inspector (`inspector-capabilities.android.json`) first:

| React Native | iOS shows it as | Android usually shows it as | Android locator used |
|---|---|---|---|
| Visible text | `name` / `label` | `text` | `android.text('Sign in')` |
| `testID` | `name` (accessibility id) | `resource-id` | `android.id('home-feature-meals')` |
| `accessibilityLabel` | `name` | `content-desc` | `android.desc('close')` |

**What runs on Android:** login, the subscriber test, and the paywall steps that
check gating, the plans, restore and closing.

**What is skipped on Android** (shown as *pending*): reading and checking the
prices, and everything from Subscribe to Stripe checkout. Those depend on iOS
behaviour (plan cards merged into one accessibility name, the iOS
`checkout.stripe.com` prompt, Safari). On Android the purchase may open in a
Chrome Custom Tab or go through Google Play Billing. Check which before writing
those steps.

1. **Install the Android driver** and make sure `adb` is on your `PATH`
   (it's in `~/Library/Android/sdk/platform-tools`):
   ```bash
   appium driver install uiautomator2
   ```
2. **Install Skylight Staging** on the phone or emulator from App Tester, then
   find its package name:
   ```bash
   adb shell pm list packages | grep -i skylight
   ```
3. **Set the variables and run** (with `appium` running in another terminal):
   ```bash
   export ANDROID_APP_ID='<package name from step 2>'
   ```
   ```bash
   npm run test:android
   ```
   To run one file: `PLATFORM=android npm run test:login`.

| Variable | What it is |
|---|---|
| `PLATFORM` | `android` to test Android; leave unset for iPhone |
| `ANDROID_APP_ID` | Skylight Staging's package name (required on Android) |
| `ANDROID_APP_ACTIVITY` | optional: the launch screen, if Appium can't find it |
| `DEVICE_UDID` | optional on Android: which device, if `adb devices` lists more than one |

Account variables are the same as on iOS.

## How the files fit together

```
wdio.conf.js                    Settings: which phone, which app, timeouts, hooks
test/
  specs/                        THE TESTS: what to do and what to check
    login.spec.js                 logging in, step by step
    meals-paywall.spec.js         Meals shows the Plus paywall on a free account
    subscriber-meals.spec.js      Meals opens with NO paywall on a subscribed account
  pageobjects/                  ONE FILE PER SCREEN: how to find things on it
    welcome.page.js               first screen when logged out
    login.page.js                 web Log In page (email, password)
    home.page.js                  home screen after login (feature icons)
    assistant-upsell.page.js      "Try Skylight Assistant" upsell (appears sometimes)
    plus-paywall.page.js          Plus subscription paywall
    meals.page.js                 Meals planner (what a subscriber sees)
    stripe-checkout.page.js       Stripe checkout web page (after Subscribe)
    account.page.js               account settings + Log Out
  helpers/
    platform.js                   iOS or Android: locator maps, app id, scrolling
    app.js                        flows across screens: restart, log out, log in
    system-prompt.js              iOS system prompts (e.g. "wants to use checkout.stripe.com")
    wait.js                       appears() / disappears() waiting helpers
    test-account.js               reads the test account from the environment
```

- **Specs** say *what* happens: "tap Meals, the paywall shows".
- **Page objects** know *how*: which locator finds the Meals icon. When the app
  changes, you usually only fix one page object, not every test.
- **Each spec file gets its own fresh session** and starts by logging out, so files
  don't depend on each other. After each file, the app is logged out again.
- Within a file, Mocha stops at the first failing step (`bail`), since later steps
  depend on earlier ones.

### Assertions

`expect(...)` checks come from WebdriverIO. Element checks wait automatically
(up to 15s, set by `waitforTimeout` in `wdio.conf.js`):

```js
await expect(HomePage.mealsIcon).toBeDisplayed();       // waits until shown
await expect(WelcomePage.heading).not.toBeDisplayed();  // waits until gone
expect(await LoginPage.emailFieldValue()).toBe(testAccount.email); // plain value
```

## Adding a test

1. Open the screen in **Appium Inspector** and click the element to get its
   accessibility id (shown as `name`).
2. Add a getter for it to that screen's page object, e.g. in `home.page.js`:
   ```js
   get rewardsIcon() { return $('~home-feature-rewards'); }
   ```
3. Write the steps in a spec file using `it('...', async () => { ... })`.

## Things this app does that the tests work around

- **Never tapped:** the Yearly/Monthly plans, "Already subscribed?" (restore),
  "Try for free", "Delete Skylight Account", and on Stripe checkout the "I agree"
  checkbox, Apple Pay and "Pay another way". The locators near them match exact
  names and types.
- **Subscribe → Stripe checkout:** the test taps Subscribe, allows the iOS prompt
  only if it's for `checkout.stripe.com`, checks the checkout page, then leaves
  with Cancel. It **stops if checkout isn't in Stripe's Sandbox (test) mode**.
- **Paywall heading is a carousel** that rotates by itself, so the Meals heading
  is checked immediately after the paywall opens.
- **Prices** are checked against `EXPECTED` in `meals-paywall.spec.js` (US App
  Store) and for internal consistency. Update `EXPECTED` when pricing changes on purpose.
- **Password first, email last** on the Log In page: Safari's contact-AutoFill
  bubble covers the password field while the email field is focused.
- **Two-step verification must be off** for every test account. If login lands on
  "Check Your Email", the test stops and says so (it can't read the code).
- **Assistant upsell** appears randomly after login; tests close it if shown.
- **Account settings** opens either the Account page or a "My Skylight" menu.
- **Password managers / keyboard suggestions:** turn off AutoFill & Passwords
  (including 1Password) and Predictive Text on the test phone. Safari's contact
  AutoFill can stay on: the password-first order above handles it.
- **Free Apple ID:** WebDriverAgent's signing expires every 7 days; the first run
  after that is slow while it rebuilds.
