import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import logger from "./lib/utils/logger"
import { verifyToken } from "./lib/utils/token"

const MEDIA_PATHS = [/\/api\/avatars\/[^/]+\/image/, /\/api\/avatars\/[^/]+\/voice/, /\/api\/tasks\/[^/]+\/video/, /\/api\/bgm\/[^/]+\/file/]
const AUTH_EXEMPT_PATHS = [/\/api\/auth\//]

export async function proxy(request: NextRequest) {
  const { method, nextUrl } = request

  if (method === "OPTIONS") {
    return NextResponse.next()
  }
  if (MEDIA_PATHS.some((re) => re.test(nextUrl.pathname))) {
    return NextResponse.next()
  }

  logger.log(`[request] ${method} ${nextUrl.pathname}${nextUrl.search}`)

  // Check if API encryption is enabled
  const encryptEnabled = process.env.API_ENCRYPT_ENABLE === "true"
  if (encryptEnabled && nextUrl.pathname.startsWith("/api/")) {
    // Skip auth check for exempt paths
    const isExempt = AUTH_EXEMPT_PATHS.some((re) => re.test(nextUrl.pathname))
    if (!isExempt) {
      const authHeader = request.headers.get("authorization")
      const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null

      if (!token || !(await verifyToken(token))) {
        logger.log(`[auth] Unauthorized request to ${nextUrl.pathname}`)
        return NextResponse.json({ message: "认证失败，请输入密钥" }, { status: 401 })
      }
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: "/api/:path*",
}
