import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

const IGNORED_PATHS = [/\/api\/avatars\/[^/]+\/image/, /\/api\/avatars\/[^/]+\/voice/, /\/api\/tasks\/[^/]+\/video/]

export function proxy(request: NextRequest) {
  const { method, nextUrl } = request

  if (!IGNORED_PATHS.some((re) => re.test(nextUrl.pathname))) {
    console.log(`[request] ${method} ${nextUrl.pathname}${nextUrl.search}`)
  }

  return NextResponse.next()
}

export const config = {
  matcher: "/api/:path*",
}
