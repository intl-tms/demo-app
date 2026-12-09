"use client";

import { FormattedMessage, useIntl } from "react-intl";

import { locales } from "@/i18n/routing";

// The client half of the page: react-intl's components and hook, reading the
// messages the layout handed to `IntlProvider`.
export function HomeContent() {
  const intl = useIntl();

  return (
    <>
      <div className="flex flex-col items-center gap-6 text-center sm:items-start sm:text-left">
        <p className="max-w-md text-lg leading-8 text-zinc-600 dark:text-zinc-400">
          <FormattedMessage
            id="home.description"
            values={{
              // From the browser's own data, not a message: a marked message
              // inside another would put two keys in one text.
              language: intl.formatDisplayName(intl.locale, { type: "language" }),
              b: (chunks) => <b className="font-medium text-zinc-950 dark:text-zinc-50">{chunks}</b>,
            }}
          />
        </p>
        <p className="text-sm text-zinc-500">
          <FormattedMessage id="home.locales" values={{ count: locales.length }} />
        </p>
      </div>
      <div className="flex flex-col gap-4 text-base font-medium sm:flex-row">
        <button
          type="button"
          className="flex h-12 w-full items-center justify-center rounded-full border border-solid border-black/[.08] px-5 transition-colors hover:border-transparent hover:bg-black/[.04] dark:border-white/[.145] dark:hover:bg-[#1a1a1a] md:w-[158px]"
        >
          {intl.formatMessage({ id: "shared.cancel" })}
        </button>
        <button
          type="button"
          className="flex h-12 w-full items-center justify-center rounded-full bg-foreground px-5 text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc] md:w-[158px]"
        >
          {intl.formatMessage({ id: "shared.ok" })}
        </button>
      </div>
    </>
  );
}
