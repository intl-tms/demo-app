# demo-app

> [!WARNING]
> The demo app's sign-in is **not authentication**: its stand-in identity
> provider lets anyone pick any demo account, with no password. The session,
> the Editor role check and the Core's check are real; only the provider is
> fake. Run it locally only.

A Next.js website that integrates [Intl TMS](https://intl-tms.github.io/),
so you can see in-context translation editing working end to end: a website
that marks its text, the endpoints that save an edit, a storage adapter, and
the Extension editing it.

Internationalization is done by [next-intl](https://next-intl.dev). The app to
run is `apps/web`: English and Danish, storing edits in MongoDB.

Intl TMS is not tied to next-intl. Two more apps run the same integration over
other message setups:

| App | Messages |
| --- | --- |
| `apps/next-intl-extracted` | next-intl's `useExtracted`: messages extracted from the code, with hashed keys. |
| `apps/react-intl-app` | [react-intl](https://formatjs.github.io/docs/react-intl/) (FormatJS): flat dotted ids, `IntlProvider` and `react-intl/server`. Its tests run marked messages through react-intl. See [its README](./apps/react-intl-app/README.md). |

It is one example of an integration, not the reference for one. Its storage
choice and the way it reads saved values are its own. To integrate your own
website, follow the
[getting started guide](https://intl-tms.github.io/developers/getting-started).

## Running it

You need:

- Node.js 24 or newer, and pnpm.
- A MongoDB database (a local instance or a hosted one) and its connection
  string.
- Chrome, for the Extension.

### 1. Clone the repositories

The demo app installs `@intl-tms/core` from npm, like any website would. The
Extension is built from its own repository.

```bash
mkdir intl-tms && cd intl-tms
git clone https://github.com/intl-tms/extension.git
git clone https://github.com/intl-tms/demo-app.git
```

### 2. Run the app

```bash
cd demo-app
pnpm install
echo 'MONGODB_URI=mongodb://localhost:27017' > apps/web/.env.local
pnpm --filter web dev
```

Open `http://localhost:3000`.

| Variable | Default | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | none, required | Where edits and usage are stored. |
| `MONGODB_DB` | `intl-tms` | The database name. |
| `SITE_URL` | `http://localhost:3000` | The origin the endpoints are published under. |
| `TMS_EDITING` | off | Set to `1` to enable editing outside `next dev`. Editing is always on in development. |
| `STORYBOOK_URL` | `http://localhost:6006` in development, none elsewhere | Storybook's origin, allowed to call the endpoints and to sign in through the pairing pop-up. Without one, there is no pairing. |
| `DEMO_ACCESS_PAGE` | off | Set to `1` to use the access page outside `next dev`. It lets anyone change any account. |

### 3. Build and load the Extension

```bash
cd ../extension
pnpm install
pnpm build
```

Open `chrome://extensions`, switch on **Developer mode**, choose **Load
unpacked** and pick the `extension/dist` folder.

### 4. Sign in as an Editor

Editors sign in with a login of their own, separate from any login the website
has for its customers. A real website signs them in with the organisation's
identity provider, such as Microsoft, and IT gives them the **Editor** role.
The demo stands in for the provider:

- `http://localhost:3000/editors/sign-in` lists three demo accounts: an
  employee with the Editor role, a translator from an agency (a guest user)
  with the role, and an employee without it. Pick one.
- `http://localhost:3000/editors/access` plays the IT department: give or
  withdraw the Editor role, disable an account, end an account's sessions at
  once, switch all editing off, or end your own session as if it ran out.

A session ends 10 hours after sign-in. The account and its role are checked
again every minute in the demo (every hour on a real website), so a withdrawn
role is refused within a minute. Restarting the app returns every account to
how it started and ends every session.

### 5. Edit something

1. On `http://localhost:3000`, click the **Intl TMS** icon.
2. Paste the Config URL: `http://localhost:3000/api/tms/config`
3. Click **On** and allow access when Chrome asks.
4. If you are not signed in, the Extension says so and offers **Sign in**.
5. Hold **Alt** and click any outlined text, change it, and click **Save all**.
   The stored row records who changed it (`changedBy`, `changedAt`), and
   every save also keeps a revision in the `revisions` collection.

The rest is in the
[Editor guide](https://intl-tms.github.io/editors/editing).

## Where the integration lives

In `apps/web/src/`:

| File | What it does |
| --- | --- |
| `tms/config.ts` | `resolveConfig` with the next-intl locales, and the `editingEnabled` deployment switch. |
| `tms/messages.ts` | Marks a page only for a signed-in Editor (`isEditingRequest`), overlays stored values on the bundled messages, and calls `markCatalog`. |
| `tms/adapter.ts` | The MongoDB storage adapter. It stores who made each change, and keeps every save as a revision. `getHistory` reads them back a page at a time for `createHandler`'s `history` hook. |
| `tms/history.test.ts` | The history against a real MongoDB, in a database it drops afterwards. Skipped unless `MONGODB_URI` is set: `MONGODB_URI=mongodb://localhost:27017 pnpm --filter web test`. |
| `editors/identity-provider.ts` | The stand-in identity provider: the only fake part. Replace it with a real provider. |
| `editors/sessions.ts` | The Editors' session: its own cookie, kept in a store, 10 hours at most, re-checked with the provider. |
| `editors/check.ts` | The `authorize` check: `sessionCheck` over Storybook's editing token or that session, the Editor role and the editing switch. |
| `editors/pairing.ts` | Storybook's sign-in: `createPairing` with the sign-in page, the session and the same re-check. |
| `editors/recipe.test.ts` | Runs the recipe against the stand-in: with and without the role, a role withdrawn, a session past 10 hours, the emergency stop, and Storybook's sign-in. `pnpm --filter web test`. |
| `app/editors/` | The sign-in page and the access page. |
| `tms/bundled.ts` | Looks up a key's bundled message so the panel edits the real pattern. |
| `i18n/request.ts` | Hands next-intl marked messages during an editing session, plain ones otherwise. |
| `app/api/tms/[...path]/route.ts` | Mounts `createHandler`, with `history: getHistory`. |

> **Demo sign-in.** Only `editors/identity-provider.ts` and the sign-in page's
> buttons are fake. Replace them with your organisation's identity provider
> before using this pattern for real content.

## Storybook

`apps/web`, `apps/next-intl-extracted` and `apps/react-intl-app` each have a Storybook, with the
`@intl-tms/core/storybook` addon set up so translations can be edited on a
story.

```bash
pnpm --filter web dev          # the app: Storybook saves through its /api/tms endpoints
pnpm --filter web storybook    # http://localhost:6006
```

Use `--filter next-intl-extracted` or `--filter react-intl-app` for the other
apps. They use port 3000 and 6006, so run one app at a time.

In Storybook's toolbar choose **Edit translations: on**. In `apps/web` the
panel then asks you to sign in: press **Sign in**, pick a demo account in the
pop-up, and the pop-up closes by itself. Storybook signs in the way a
Storybook published on another site would, through a pop-up on the app's
login, even though it runs on the same computer. Then hold Alt and click an
outlined text.

A line under the key says when the translation last changed and who saved it,
from the `revisions` collection. Click it to see every saved version in a sheet
over the panel, filter it by language, and see what each would change.
**Restore** puts one back into the draft; **Save all** stores it. The Extension
(0.7.0 and later) shows the same.

The addon is configured in `.storybook/preview.tsx`, and the panel's sign-in
area is drawn by the demo's own React view, `.storybook/sign-in-view.tsx`. The
app lists Storybook's origin in `src/app/api/tms/[...path]/route.ts`
(`STORYBOOK_URL`, default `http://localhost:6006`): the pop-up signs in no
other origin. The access page shows each account's Storybook sign-ins, and
**End all sessions now** ends them too.

Storybook expects the app at `http://localhost:3000`. If your `.env.local` sets
`SITE_URL` to another port, change the address in `.storybook/preview.tsx` to
match.

`.storybook/navigation.mock.ts` replaces `src/i18n/navigation` in stories:
Storybook 10.6's App Router mock does not support Next.js 16.4 yet. Remove it,
and its alias in `.storybook/main.ts`, once it does.

## Generating a new Next.js app

The repo ships a `next-app` Turborepo generator that scaffolds a Next.js app (TypeScript, Tailwind CSS, ESLint) into `apps/`.

Run it from anywhere in the repo:

```bash
pnpm turbo gen next-app
```

You'll be prompted for the app name. To skip the prompt, pass the name with `--args`:

```bash
pnpm turbo gen next-app --args my-app
```

The name is dash-cased (`My App` becomes `my-app`) and used as both the folder name (`apps/my-app`) and the `name` in the new `package.json`. It may only contain letters, numbers and dashes, and the generator refuses to overwrite an existing `apps/<name>`.

Then install dependencies and start the app:

```bash
pnpm install
pnpm --filter my-app dev
```

The new app is picked up automatically by the `apps/*` workspace glob, and its `turbo.json` extends the root config, so `pnpm build`, `pnpm lint` and `pnpm check-types` include it without further setup.

### Changing what gets generated

The generator lives in `turbo/generators`:

- `config.ts` defines the prompt, validation and actions.
- `templates/next-app/` holds the files copied into the new app. Files ending in `.hbs` are rendered with Handlebars (for example `{{ dashCase name }}`) and have the extension stripped; everything else is copied as is.

## License

[MIT](./LICENSE)
