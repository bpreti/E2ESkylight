# Skylight iOS: Subscription E2E Test, Strategy & Findings

## Summary

I built an end-to-end Appium suite that runs against **Skylight Staging on a real iPhone** and covers the
**free-to-Plus subscription flow**: a free user logs in, opens a Plus-only feature (Meals), sees the
paywall, starts checkout, and reaches Stripe checkout with the correct price and legal terms. The suite
then leaves checkout without paying and logs out, so it can run again immediately. A second account with a
subscription checks the other side of the same rule: Meals opens straight into the meal planner, with no paywall.

**23 checks in 3 test files, all passing on device.**

| | |
|---|---|
| **Stack** | Appium 4 + XCUITest driver, WebdriverIO 10 test runner, Mocha, JavaScript |
| **Device** | iPhone 14 Pro, iOS 27.2, connected over USB |
| **Accounts** | A free staging account and a subscribed (Skylight Assistant) account, each with a Skylight device added and two-step verification turned off |
| **Run** | `npm test` (both files), `npm run test:login`, `npm run test:paywall`, `npm run test:subscriber` |

## What I validate, and why

I picked **paywall gating → checkout** as the critical flow because it is where revenue starts. A regression
here either gives paid features away for free or stops people from paying. I validate it in layers, from
"can a user get there" to "is what we charge correct".

| Area | What the test checks | Why it matters |
|---|---|---|
| **Login** (`login.spec.js`, 9 steps) | Starts logged out → welcome screen → web Log In page → credentials entered correctly → login page goes away → no email-code screen → not bounced back to welcome → home screen | Every subscription flow depends on it. It runs separately so a login failure isn't misreported as a paywall bug. |
| **Gating** | A free user tapping **Meals** gets the **Plus paywall**, opened on the Meals slide | The core entitlement rule, and the paywall matches what the user tapped |
| **Pricing** | Monthly **$7.99** and Yearly **$79** match the expected values, and Yearly is marked "Most popular" | Catches accidental price changes. Expected prices live in one place (`EXPECTED`). |
| **Price consistency** | Crossed-out yearly = 12 × monthly; "Save 18%" matches the real discount; "Less than $1.60/week" holds true | Catches pricing set up wrong even when each number looks fine on its own |
| **Paywall usability** | Both plans shown, **"Already subscribed?"** (restore) shown and enabled, **Subscribe** enabled, **×** closes back to home | People can buy, existing subscribers can get access back, and nobody gets stuck |
| **Checkout handoff** | Subscribe → iOS prompt for **checkout.stripe.com** (only that prompt is accepted) → Stripe checkout opens | Confirms the purchase path actually reaches the payment provider |
| **Checkout content** | **Sandbox** badge; **$79.00 per year**, matching the paywall; Skylight's **Terms of Service** and **Privacy Policy** links; "I agree" box shown, unticked | Price parity between app and checkout, plus the required legal disclosure before buying |
| **Exit** | Cancel returns to the paywall; × returns home | No dead ends after leaving checkout |
| **Subscriber access** (`subscriber-meals.spec.js`, 4 steps) | A subscribed account taps **Meals** → the meal planner opens (Today, Filter, Recipes, and Breakfast / Lunch / Dinner / Snack); **no part of the paywall appears for 8 s**; back returns home | The other half of the rule: paying customers must never be blocked. Gating that is too strict is as costly as gating that is too loose. |

**Safety by design:** the test never ticks "I agree", never taps Apple Pay or "Pay another way", and never
taps restore, a plan option, "Try for free" or "Delete Skylight Account". It **stops immediately if checkout
isn't in Stripe Sandbox mode**, so a misconfigured staging environment can't lead to a live checkout.

## What I deliberately left out

- **Completing a purchase.** There is no way to reset a test account's subscription on staging, and every new
  account needs email verification to finish signing up. A purchase test would therefore work **once per
  account** and then fail on every later run. I stopped at Stripe checkout, which still covers price parity
  and the legal terms, and recommend a staging **subscription-reset hook** (see Next steps).
- **Other Plus features** (Rewards, Recipes, Messages, Shortcut). They use the same paywall; adding them is a short spec each.

## Key decisions

- **WebdriverIO + Mocha with page objects.** Specs read as user steps (`HomePage.mealsIcon.click()`), and each
  screen's locators live in one file, so an app change usually means one fix.
- **Each spec file is independent.** It gets its own Appium session, starts by logging out (restarting the app
  first), and logs out again afterwards. Mocha `bail` stops a file at its first failure, since later steps
  depend on earlier ones. A screenshot is saved for every failed step.
- **Proving something *doesn't* appear.** A missing paywall can't be checked once, because it may still be
  sliding up. The subscriber test watches for 8 s for any part of it (Subscribe, the plans or restore), and also
  checks that the real Meals screen opened, so a blank or broken screen can't pass as "no paywall".
- **Optional screens are handled, not assumed.** The Skylight Assistant upsell appears at random after login.
  The tests close it if it shows up and log whether it did.
- **Password first, then email.** Safari's contact AutoFill shows a suggestion bubble over the password field
  while the email field is focused, and tapping the password field picked that suggestion and overwrote the
  email. Entering the password first means the only tap afterwards is Log In, below the bubble. The test then
  reads back the email field to confirm it.
- **"Is it gone?" checks search for visible elements only.** Re-checking an element during a close animation
  caused stale-element errors and ~2.5 s delays, so these checks only run a fresh visible-only search.
- **`strictSelectors: false`.** The app often gives a text and its container the same accessibility name, so I
  keep first-match behaviour and use type-specific locators where duplicates matter.
- **No secrets in code.** The Team ID, email and password come from environment variables.
- **Test phone setup:** all AutoFill & Passwords sources turned off (General → AutoFill & Passwords). Safari's
  Contact Info is left on, and the password-first order above handles it.
- **How I worked:** I used Claude Code to help set up the project structure and to find element locators
  quickly. I made the testing decisions, and ran and checked every test on the device.

## Findings to raise with the team

1. **No Terms of Use / Privacy Policy links on the paywall.** They appear on the welcome screen and in Stripe
   checkout, but not on the paywall itself. Apple expects subscription terms and links before purchase
   (App Store Review Guideline 3.1.2), so this is a possible review risk.
2. **Product naming mismatch.** The paywall sells "**Plus**", but Stripe checkout says "**Subscribe to Calendar Plus**".
3. **Accessibility naming.** Many elements share one name between a text and its container, and some controls
   aren't exposed on their own. For example, the home screen's "Learn more" exists only inside one combined
   label, so it can't be found by name. Unique accessibility IDs would help both automation and VoiceOver users.
4. **No subscription reset on staging.** This blocks a repeatable purchase test (see above).
5. **Auto-rotating paywall heading.** The carousel changes slides every few seconds, so tests have to check
   the heading immediately. It's worth confirming that the rotation is intended.

## Problems I ran into

| Problem | Cause | Fix |
|---|---|---|
| WebDriverAgent wouldn't build: "0 valid signing identities" | Apple's WWDR G3 intermediate certificate was missing; only the expired 2023 one was installed | Installed the G3 certificate from Apple |
| "xcodebuild failed with code 65" (several times) | iOS didn't trust the free-account developer certificate; the trust lapsed again a day later | Trusted it in Settings → General → VPN & Device Management. Ran WebDriverAgent directly in xcodebuild to get the real error, since Appium only reports code 65. |
| Login stuck on a Face ID prompt | 1Password AutoFill opened its unlock prompt | Turned off AutoFill & Passwords on the test phone |
| Email overwritten / typed several times | Safari's contact-AutoFill bubble covered the password field; `getAttribute('value')` returns null for the web field, so the retry loop kept retyping | Password-first order; read the value from the page source; no blind retries |
| "Not authorized for performing UI testing actions" | A leftover WebDriverAgent run (from a manual xcodebuild check) was still holding the phone's test connection | Stopped the leftover process; only one test runner can control the phone at a time (`pgrep -fl "xcodebuild.*WebDriverAgent"`) |
| Tests failed after the phone was unplugged | Two Appium servers were running on port 4723, and the old one was stuck | One server only (documented check: `lsof -iTCP:4723`) |
| Tests failed on the second run | The app stayed logged in from the previous run | Logout before and after each spec file |
| Logout couldn't find "Log Out" | Account settings sometimes opens a "My Skylight" menu instead of the Account page (after the upsell is closed) | The logout handles both routes, and scrolls if needed |
| Stale-element warnings and slow steps | Re-checking an element during the paywall's close animation | Visible-only search for "is it gone?" checks |
| Every check failed after moving to the WebdriverIO runner | WebdriverIO 10 strict mode rejects locators that match more than one element | `strictSelectors: false`, plus type-specific locators |
| Subscriber login stopped at a "Check Your Email" code screen, and the login test still passed that step | The new account had two-step verification on; the code page also replaces the Log In form, so "Log In page is gone" was true | Turned it off for the test user. Login now checks for that screen and fails with a clear message. |
| Meal sections "not displayed" though they were on screen | The planner keeps off-screen days in the list, and the first match was one of those | Meal-section locators match visible elements only |
| Couldn't tap "Continue" on the checkout prompt | It's an iOS system prompt, not part of the app | Used Appium's `mobile: alert` commands, checking the prompt text first |

## Next steps

1. **A staging subscription-reset hook** (API or admin tool), which would allow a full **purchase → Plus
   unlocked** test with Stripe test cards.
2. **Extend to the other Plus features**, which can mostly reuse the paywall page object.
3. **A stable device setup for CI:** a paid Apple developer account (no 7-day re-signing, no trust lapses) and
   a dedicated test phone; then run the suite on every staging build.
4. **Unique accessibility IDs** on paywall and checkout controls, so locators don't depend on display text.
