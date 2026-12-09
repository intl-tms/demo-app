import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";

import { Providers } from "@/i18n/provider";
import { locales, type Locale } from "@/i18n/routing";
import { getMessages } from "@/i18n/server";

import "../globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Static on purpose: marked text must never reach the document head.
export const metadata: Metadata = {
  title: "React-Intl",
  description: "Intl TMS with react-intl",
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

// Loads the messages and hands them to react-intl's client provider.
async function Intl({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return (
    <Providers locale={locale} messages={await getMessages(locale)}>
      {children}
    </Providers>
  );
}

export default async function RootLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;

  return (
    <html
      lang={locale}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* Messages depend on the editing cookie when editing is enabled */}
        <Suspense>
          <Intl locale={locale as Locale}>{children}</Intl>
        </Suspense>
      </body>
    </html>
  );
}
