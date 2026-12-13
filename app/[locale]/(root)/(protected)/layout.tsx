import { redirect } from "next/navigation"

import { auth } from "@/auth"
import { routing, type Locale } from "@/i18n/routing"

/**
 * Server-side guard for every authenticated page. The proxy only does an optimistic
 * cookie check, so the real verification happens here before any data is read.
 */
const ProtectedLayout = async ({
  children,
  params
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) => {
  const { locale } = await params
  const session = await auth()

  if (!session) {
    const target = routing.locales.includes(locale as Locale) ? locale : routing.defaultLocale
    redirect(`/${target}/signin`)
  }

  return (
    <div className="w-full flex-1 flex flex-col items-center">
      {children}
    </div>
  )
}

export default ProtectedLayout
