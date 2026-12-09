"use client";

import { useTransition } from "react";
import { useIntl } from "react-intl";

import { useSwitchLocale } from "@/i18n/navigation";
import { hasLocale, locales } from "@/i18n/routing";

export function LocaleSwitcher() {
  const intl = useIntl();
  const switchLocale = useSwitchLocale();
  const [isPending, startTransition] = useTransition();

  return (
    <select
      aria-label={intl.formatMessage({ id: "localeSwitcher.label" })}
      value={intl.locale}
      disabled={isPending}
      onChange={(event) => {
        const nextLocale = event.target.value;
        if (!hasLocale(nextLocale)) return;
        startTransition(() => switchLocale(nextLocale));
      }}
      className="h-9 rounded-full border border-solid border-black/[.08] bg-transparent px-3 text-sm font-medium text-black transition-colors hover:bg-black/[.04] disabled:opacity-50 dark:border-white/[.145] dark:text-zinc-50 dark:hover:bg-[#1a1a1a]"
    >
      {locales.map((cur) => (
        <option key={cur} value={cur}>
          {intl.formatMessage({ id: `localeSwitcher.locales.${cur}` })}
        </option>
      ))}
    </select>
  );
}
