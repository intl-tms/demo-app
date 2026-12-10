// The Storybook origins that may sign in through the pairing pop-up. Every page
// on a listed origin can open the pop-up, so `localhost` is listed only in
// development: a deployed website lists its published Storybook, or none.

/** The listed origins: `STORYBOOK_URL`, or `http://localhost:6006` in development, or none. */
export function storybookOrigins(env: {STORYBOOK_URL?: string; NODE_ENV?: string}): string[] {
  const url = env.STORYBOOK_URL ?? (env.NODE_ENV === 'development' ? 'http://localhost:6006' : undefined);
  return url === undefined || url === '' ? [] : [new URL(url).origin];
}
