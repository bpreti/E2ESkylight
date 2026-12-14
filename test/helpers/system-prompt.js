// iOS system prompts (drawn by iOS, not the app), e.g.
//   "Skylight Staging" Wants to Use "checkout.stripe.com" to Sign In   [Cancel] [Continue]
// They aren't in the app's element tree, so Appium's alert commands are used instead.
//
// iOS ONLY. Android has no equivalent prompt before checkout, so the Android run
// skips the steps that use these helpers (see meals-paywall.spec.js).

/**
 * Wait up to `timeout` ms for a system prompt. Returns { text, buttons } or null.
 */
export async function waitForSystemPrompt(timeout = 10000) {
  let buttons = null;
  await browser.waitUntil(async () => {
    buttons = await browser.execute('mobile: alert', { action: 'getButtons' }).catch(() => null);
    return Array.isArray(buttons) && buttons.length > 0;
  }, { timeout, interval: 500 }).catch(() => {});
  if (!buttons) return null;
  const text = await browser.getAlertText().catch(() => '');
  return { text, buttons };
}

/** Tap a button on the system prompt that is showing, by its label. */
export async function tapSystemPromptButton(label) {
  await browser.execute('mobile: alert', { action: 'accept', buttonLabel: label });
}
