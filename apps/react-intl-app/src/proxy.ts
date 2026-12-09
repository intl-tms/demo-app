import {match} from '@formatjs/intl-localematcher';
import {NextResponse, type NextRequest} from 'next/server';
import {defaultLocale, hasLocale, locales} from './i18n/routing';

// react-intl formats; picking the locale for a URL is the website's. A path
// without a locale is sent to the best match for the browser's languages.
function preferredLocale(request: NextRequest) {
  const requested = (request.headers.get('accept-language') ?? '')
    .split(',')
    .map((part) => part.split(';')[0]!.trim())
    .filter((tag) => tag !== '' && tag !== '*');
  try {
    return match(requested, [...locales], defaultLocale);
  } catch {
    // A malformed language tag in the header.
    return defaultLocale;
  }
}

export default function proxy(request: NextRequest) {
  const [, first] = request.nextUrl.pathname.split('/');
  if (hasLocale(first)) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = `/${preferredLocale(request)}${request.nextUrl.pathname === '/' ? '' : request.nextUrl.pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Match all pathnames except for
  // - … if they start with `/api`, `/editors`, `/trpc`, `/_next` or `/_vercel`
  // - … the ones containing a dot (e.g. `favicon.ico`)
  matcher: '/((?!api|editors|trpc|_next|_vercel|.*\\..*).*)'
};
