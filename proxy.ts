import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server"

import { chain } from "@/middleware/chain"
import { withAuthMiddleware } from "@/middleware/with-auth-middleware"
import { withIntlMiddleware } from "@/middleware/with-Intl-middleware"

// Run the middlewares in order: auth gate first, then locale routing.
const baseMiddleware = chain(withAuthMiddleware, withIntlMiddleware)

/**
 * Proxy (the Next.js 16 name for middleware) stays deliberately cheap.
 * It used to wrap every request in NextAuth's `auth()`, which resolved the full
 * session - including a database read - before the page even started rendering.
 * Authorization now happens in the protected layout and in the server actions;
 * this only performs the optimistic cookie check the Next.js docs recommend.
 */
const proxy = async (req: NextRequest) => {
  const res = NextResponse.next()
  const event = {} as NextFetchEvent
  return await baseMiddleware(req, event, res)
}

export default proxy

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|images|favicon.ico|.*\\..*).*)"]
}
