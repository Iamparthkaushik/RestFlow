import type { Metadata } from "next"
import { NextIntlClientProvider } from "next-intl"
import { getMessages, setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"
import { SessionProvider } from "next-auth/react"
import { Locale, routing } from "@/i18n/routing"
import "./globals.css"

import ThemeProvider from "@/providers/theme-provider"
import { Navbar } from "@/components/shared/navbar"
import { Footer } from "@/components/shared/footer"
import { Toaster } from "@/components/ui/toaster"

import { BottomNav } from "@/components/shared/bottom-nav"

export const metadata: Metadata = {
  title: "RestFlow — Smart Workout Recovery",
  description: "RestFlow uses an advanced dynamic algorithm to optimize your rest between sets.",
}

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#070a0f" },
  ],
}

/**
 * Prerender every supported locale. Without this the [locale] segment can never be
 * generated ahead of time and every page is a serverless render.
 */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export default async function AppLayout({
  children,
  params
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  if (!routing.locales.includes(locale as Locale)) {
    notFound()
  }

  // Required for next-intl to render statically instead of reading request headers
  setRequestLocale(locale)

  const messages = await getMessages()

  return (
    <html suppressHydrationWarning lang={locale}>
      <body className="min-h-screen min-h-[100dvh] flex flex-col bg-background text-foreground antialiased overflow-x-hidden selection:bg-primary/20 selection:text-primary">
        <SessionProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <NextIntlClientProvider messages={messages}>
              <Navbar />
              <main className="flex-1 flex flex-col w-full">
                {children}
              </main>
              <Footer />
              <BottomNav />
              <Toaster />
            </NextIntlClientProvider>
          </ThemeProvider>
        </SessionProvider>
      </body>
    </html>
  )
}
