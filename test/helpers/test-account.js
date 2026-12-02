// Staging test accounts. Passed in from the shell (see README.md) so no
// password is ever written in any file.

/** Free account (no subscription): used to check the paywall appears. */
export const testAccount = {
  email: process.env.SKYLIGHT_EMAIL,
  password: process.env.SKYLIGHT_PASSWORD,
  envNames: ['SKYLIGHT_EMAIL', 'SKYLIGHT_PASSWORD'],
};

/** Subscribed account (Skylight Assistant): used to check there's NO paywall. */
export const subscriberAccount = {
  email: process.env.SKYLIGHT_SUBSCRIBER_EMAIL,
  password: process.env.SKYLIGHT_SUBSCRIBER_PASSWORD,
  envNames: ['SKYLIGHT_SUBSCRIBER_EMAIL', 'SKYLIGHT_SUBSCRIBER_PASSWORD'],
};

/** Stop with a clear message if an account's environment variables aren't set. */
export function requireAccount(account) {
  const missing = account.envNames.filter((name) => !process.env[name]);
  if (missing.length) {
    throw new Error(`Set these environment variables first: ${missing.join(', ')} (see README.md)`);
  }
}
