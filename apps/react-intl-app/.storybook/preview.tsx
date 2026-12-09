import type {Preview} from '@storybook/nextjs-vite';
import {IntlProvider} from 'react-intl';
import {createStorybookAddon} from '@intl-tms/core/storybook';
import {signInView} from './sign-in-view';
import {catalogs} from '../src/i18n/catalogs';
import {defaultLocale, locales, type Locale} from '../src/i18n/routing';
import {markOptions} from '../src/tms/keys';
import '../src/app/globals.css';

// Edits go to the endpoints of the running app (`pnpm dev`), which lists this
// Storybook's origin in its cross-origin policy. Editors sign in through a
// pop-up on the app's login, as a Storybook published on another site would:
// the panel's sign-in area is drawn by the demo's own view.
const tms = createStorybookAddon({config: 'http://localhost:3000/api/tms/config', signInView});

const preview: Preview = {
  parameters: {
    layout: 'fullscreen'
  },
  globalTypes: {
    locale: {
      description: 'The locale stories are rendered in',
      toolbar: {title: 'Locale', icon: 'globe', items: [...locales], dynamicTitle: true}
    },
    ...tms.globalTypes
  },
  initialGlobals: {locale: defaultLocale, ...tms.initialGlobals},
  decorators: [
    (Story, context) => {
      const locale = context.globals.locale as Locale;
      return (
        // Marked only while "Edit translations" is on in the toolbar, with the
        // same keys as the app: the dotted ids as written.
        <IntlProvider locale={locale} defaultLocale={defaultLocale} messages={tms.mark(catalogs[locale], context, markOptions)}>
          <Story />
        </IntlProvider>
      );
    },
    tms.decorator
  ]
};

export default preview;
