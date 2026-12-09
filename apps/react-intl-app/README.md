# react-intl-app

The demo website with [react-intl](https://formatjs.github.io/docs/react-intl/)
in place of next-intl: English and Danish, edits stored in MongoDB (database
`intl-tms-react-intl` by default), the same Editors' login and Storybook as
`apps/web`. It is here to show that Intl TMS works on the messages, whichever
library formats them.

```bash
echo 'MONGODB_URI=mongodb://localhost:27017' > .env.local
pnpm --filter react-intl-app dev        # http://localhost:3000
pnpm --filter react-intl-app storybook  # http://localhost:6006
pnpm --filter react-intl-app test
```

## What differs from `apps/web`

| File | What it does |
| --- | --- |
| `messages/*.json` | react-intl's flat messages: dotted ids to ICU patterns. |
| `src/tms/keys.ts` | Marks with `separator: '/'`, so the key is the id as written (`home.title`) rather than `home\.title`. Every place that turns an id into a key uses it, Storybook too. |
| `src/i18n/server.ts` | Loads a locale's messages, marked during an editing session, and gives Server Components `createIntl` from `react-intl/server`. |
| `src/i18n/provider.tsx` | react-intl's `IntlProvider`, a client component the layout hands the messages to. |
| `src/proxy.ts` | Sends a path without a locale to the browser's best match (`@formatjs/intl-localematcher`). react-intl has no routing. |
| `src/tms/react-intl.test.tsx` | Runs the marked messages through react-intl, with `createIntl` and with `IntlProvider`/`FormattedMessage`: every text names its id, plural and rich-text messages still format, the visible text is unchanged, and a saved value is formatted like a bundled one. |

The page uses both of react-intl's paths: the heading is formatted on the
server, the rest by client components with `useIntl` and `FormattedMessage`.

Messages are plain strings with explicit ids, formatted at runtime. A website
that precompiles messages to an AST (`formatjs compile --ast` or the SWC
plugin's `ast: true`) has to mark and overlay the strings before compiling
them, or compile the stored values at request time: a saved value is a
pattern string.

A value passed into a message (`{language}` here) should not itself be a
formatted message: during an editing session it would carry a second marker
into the same text. The page uses `formatDisplayName` for it.
