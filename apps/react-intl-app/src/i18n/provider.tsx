'use client';

import type {ReactNode} from 'react';
import {IntlProvider} from 'react-intl';
import type {Messages} from './catalogs';
import {defaultLocale} from './routing';

// react-intl's provider is a client component; the layout, a Server Component,
// hands it the messages it loaded.
export function Providers({locale, messages, children}: {locale: string; messages: Messages; children: ReactNode}) {
  return (
    <IntlProvider locale={locale} defaultLocale={defaultLocale} messages={messages}>
      {children}
    </IntlProvider>
  );
}
