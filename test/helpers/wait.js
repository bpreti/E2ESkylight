// Small waiting helpers used by the page objects.
import { isAndroid } from './platform.js';

// true if the element shows up within `timeout` ms, false otherwise (never throws).
// Use it for things that only appear SOMETIMES (e.g. the Assistant upsell).
// For things that MUST appear, use expect(element).toBeDisplayed() in the test instead.
export const appears = (element, timeout) =>
  element.waitForDisplayed({ timeout }).catch(() => false);

// Turn a selector into one that only matches elements visible right now.
// iOS:
//   '~name'                      -> name == "name" AND visible == 1
//   '-ios predicate string:...'  -> (...) AND visible == 1
// Android: unchanged. UiAutomator2 only reports elements that are on screen.
const visibleOnly = (selector) => {
  if (isAndroid()) return selector;
  const P = '-ios predicate string:';
  if (selector.startsWith('~')) return `${P}name == ${JSON.stringify(selector.slice(1))} AND visible == 1`;
  if (selector.startsWith(P)) return `${P}(${selector.slice(P.length)}) AND visible == 1`;
  throw new Error(`visibleOnly() does not support selector: ${selector}`);
};

// true if nothing matching `selector` is visible within `timeout` ms.
// It only ever *searches* (an empty result = gone) and never asks an element it
// found earlier "are you visible?". During a close animation that element can
// vanish mid-question, which causes "stale element" warnings and ~2.5s delays.
export const disappears = (selector, timeout = 10000) => {
  const visible = visibleOnly(selector);
  return browser.waitUntil(async () => (await $$(visible)).length === 0,
    { timeout, interval: 500 }).catch(() => false);
};

// true if nothing matching `selectors` (one selector or a list) becomes visible
// during the next `ms` ms. Use it to prove something does NOT show up (e.g. no
// paywall for a subscriber).
export const staysAbsent = async (selectors, ms = 8000) => {
  const visible = [].concat(selectors).map(visibleOnly);
  const end = Date.now() + ms;
  while (Date.now() < end) {
    for (const selector of visible) {
      if ((await $$(selector)).length > 0) return false;
    }
    await browser.pause(500);
  }
  return true;
};
