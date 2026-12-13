import { NextResponse, type NextRequest } from "next/server"

import { routes } from "@/routes"
import { routing } from "@/i18n/routing"
import type { Middleware } from "./chain"

const SESSION_COOKIES = ["authjs.session-token", "__Secure-authjs.session-token"]

/**
 * Optimistic check only: is a session cookie present?
 * The cookie is verified for real in the protected layout and in every action,
 * so a forged or expired cookie cannot read any data.
 */
const hasSessionCookie = (req: NextRequest) =>
  SESSION_COOKIES.some((name) => req.cookies.has(name))

// Remove locale prefix from pathname
const normalizePathname = (pathname: string): string => {
  const localePattern = routing.locales.join("|")
  const regex = new RegExp(`^\\/(${localePattern})(?=\\/|$)`)
  const normalized = pathname.replace(regex, "")
  return normalized === "" ? "/" : normalized
}

export const withAuthMiddleware: Middleware = async (req, _event, _res) => {
  const res = _res ?? NextResponse.next()

  const { nextUrl } = req
  const isLoggedIn = hasSessionCookie(req)
  const pathname = normalizePathname(nextUrl.pathname)

  // Keep the redirect inside the active locale instead of bouncing through a
  // locale-less URL that the intl middleware would have to redirect again.
  const localeMatch = nextUrl.pathname.match(
    new RegExp(`^/(${routing.locales.join("|")})(?=/|$)`)
  )
  const currentLocale = localeMatch?.[1] ?? routing.defaultLocale

  const isPublic = routes.public.includes(pathname)
  const isAuthRoute = routes.auth.includes(pathname)

  // Not logged in -> redirect protected routes to /signin
  // (the inverse redirect is intentionally gone: a stale cookie would otherwise
  // bounce between /signin and a protected route that rejects it)
  if (!isPublic && !isLoggedIn && !isAuthRoute) {
    const callbackUrl = pathname + (nextUrl.search || "")
    const encoded = encodeURIComponent(callbackUrl)
    return NextResponse.redirect(
      new URL(`/${currentLocale}/signin?callbackUrl=${encoded}`, nextUrl)
    )
  }

  return res
}
