// Intl TMS is not tied to next-intl: marking works on the messages, before any
// i18n library sees them. This runs the marked messages through react-intl, on
// the server (`react-intl/server`) and in components (`IntlProvider`), and
// checks that every formatted text still names the key it came from.

import {decode, detect, strip} from '@intl-tms/core';
import {renderToStaticMarkup} from 'react-dom/server';
import {FormattedMessage, IntlProvider, useIntl} from 'react-intl';
import {createIntl, createIntlCache} from 'react-intl/server';
import {describe, expect, it, vi} from 'vitest';
import {catalogs} from '@/i18n/catalogs';
import {locales} from '@/i18n/routing';
import {bundledValues} from './bundled';
import {keyOf, markMessages, withStoredValues} from './keys';

const cache = createIntlCache();

// Values for every placeholder and tag the bundled messages use.
const values = {language: 'English', count: 2, b: (chunks: unknown[]) => `<b>${chunks.join('')}</b>`};

function intlFor(locale: string, messages: Record<string, string>, onError = vi.fn()) {
  return {intl: createIntl({locale, messages, onError}, cache), onError};
}

describe.each(locales)('react-intl in %s', (locale) => {
  const bundled = catalogs[locale];
  const ids = Object.keys(bundled);

  it('formats every marked message with a marker that names its id', () => {
    const {intl, onError} = intlFor(locale, markMessages(bundled));
    for (const id of ids) {
      const text = String(intl.formatMessage({id}, values));
      expect(decode(text)?.key, id).toBe(id);
    }
    // A marker must not turn into a parse error, a missing message or a fallback.
    expect(onError).not.toHaveBeenCalled();
  });

  it('formats a marked message to the same visible text as the unmarked one', () => {
    const marked = intlFor(locale, markMessages(bundled)).intl;
    const plain = intlFor(locale, bundled).intl;
    for (const id of ids) {
      expect(strip(String(marked.formatMessage({id}, values))), id).toBe(String(plain.formatMessage({id}, values)));
    }
  });

  it('leaves the unmarked messages without a marker', () => {
    const {intl} = intlFor(locale, bundled);
    for (const id of ids) expect(detect(String(intl.formatMessage({id}, values))), id).toBe(false);
  });

  it('keeps plural and select messages working', () => {
    const {intl} = intlFor(locale, markMessages(bundled));
    const one = String(intl.formatMessage({id: 'home.locales'}, {count: 1}));
    const many = String(intl.formatMessage({id: 'home.locales'}, {count: 2}));
    expect([decode(one)?.key, decode(many)?.key]).toEqual(['home.locales', 'home.locales']);
    expect(strip(one)).toMatch(/^1 /);
    expect(strip(many)).toMatch(/^2 /);
  });
});

describe('react-intl components', () => {
  function Page() {
    const intl = useIntl();
    return (
      <main>
        <h1>{intl.formatMessage({id: 'home.title'})}</h1>
        <p>
          <FormattedMessage id="home.description" values={{language: 'Dansk', b: (chunks) => <b>{chunks}</b>}} />
        </p>
        <button type="button">{intl.formatMessage({id: 'shared.ok'})}</button>
      </main>
    );
  }

  const render = (messages: Record<string, string>) =>
    renderToStaticMarkup(
      <IntlProvider locale="da" defaultLocale="en" messages={messages} onError={() => {}}>
        <Page />
      </IntlProvider>
    );

  // The keys in rendered HTML, in document order, as the editing tools find them.
  function keysIn(html: string) {
    const keys: string[] = [];
    for (const text of html.split(/<[^>]+>/)) {
      const found = decode(text);
      if (found) keys.push(found.key);
    }
    return keys;
  }

  it('renders a marker into the text of each element, rich text included', () => {
    const html = render(markMessages(catalogs.da));
    expect(keysIn(html)).toEqual(['home.title', 'home.description', 'shared.ok']);
    // The tag in the message still becomes an element.
    expect(html).toContain('<b>react-intl</b>');
  });

  it('renders the same visible page as without marking', () => {
    expect(strip(render(markMessages(catalogs.da)))).toBe(render(catalogs.da));
  });
});

describe('ids and keys', () => {
  it('uses the dotted id as the key, without escaping the dots', () => {
    expect(keyOf('home.title')).toBe('home.title');
    expect(decode(markMessages({'home.title': 'Hi'})['home.title']!)?.key).toBe('home.title');
  });

  it('a key with the shared prefix stays a Shared translation key', () => {
    expect(decode(markMessages(catalogs.en)['shared.ok']!)?.key).toBe('shared.ok');
  });

  it('answers a key with its bundled message in every locale', () => {
    expect(bundledValues('home.title')).toEqual({en: 'Hello world!', da: 'Hej verden!'});
  });

  it('shows a saved value in place of the bundled one, marked with the same key', () => {
    const stored = new Map([['home.title', 'Hej, verden!']]);
    const {intl} = intlFor('da', markMessages(withStoredValues(catalogs.da, stored)));
    const text = String(intl.formatMessage({id: 'home.title'}));
    expect(decode(text)).toEqual({key: 'home.title', value: 'Hej, verden!'});
  });

  it('a saved value with ICU arguments is formatted by react-intl', () => {
    const stored = new Map([['home.description', 'På {language}, med <b>fed</b> tekst.']]);
    const {intl} = intlFor('da', markMessages(withStoredValues(catalogs.da, stored)));
    const text = String(intl.formatMessage({id: 'home.description'}, {...values, language: 'dansk'}));
    expect(decode(text)).toEqual({key: 'home.description', value: 'På dansk, med <b>fed</b> tekst.'});
  });
});
