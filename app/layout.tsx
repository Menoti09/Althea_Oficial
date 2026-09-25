import type { Metadata } from "next";
import localFont from "next/font/local";
import { I18nProvider } from "@/components/i18n/i18n-provider";
import { HTML_LANG } from "@/lib/i18n/config";
import { getLocale } from "@/lib/i18n/server";
import { cookies } from "next/headers";
import { ThemeProvider } from "@/components/theme/theme-toggle";
import { TEMA_COOKIE, parseTema } from "@/lib/theme";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "Althea",
  description: "Inteligência financeira para clínicas de saúde",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = getLocale();
  const tema = parseTema(cookies().get(TEMA_COOKIE)?.value);

  return (
    <html lang={HTML_LANG[locale]} className={tema === "escuro" ? "dark" : undefined}>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <I18nProvider locale={locale}>
          <ThemeProvider temaInicial={tema}>{children}</ThemeProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
