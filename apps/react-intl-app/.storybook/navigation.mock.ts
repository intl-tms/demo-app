// Stands in for `src/i18n/navigation` in stories. A story has no route, and
// Storybook 10.6's App Router mock does not support Next.js 16.4 yet
// (`useRouter` reads a layout context field the mock does not provide), so the
// locale switcher gets this instead; the toolbar's Locale switches a story.
export const useSwitchLocale = () => () => {};
