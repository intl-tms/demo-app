'use client';

import {usePathname, useRouter} from 'next/navigation';
import {useCallback} from 'react';
import type {Locale} from './routing';

/** Moves the current page to another locale by swapping its `[locale]` segment. */
export function useSwitchLocale() {
  const pathname = usePathname();
  const router = useRouter();
  return useCallback(
    (locale: Locale) => {
      const [, , ...rest] = pathname.split('/');
      router.replace(`/${[locale, ...rest].join('/')}`);
    },
    [pathname, router]
  );
}
