import { NextResponse } from "next/server"
import { z } from "zod"

import { getSignedUrl } from "@/lib/utils/cos"
import { getErrorMessage } from "@/lib/utils/api"
import logger from "@/lib/utils/logger"

const querySchema = z.object({
  key: z.string().min(1),
})

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const { key } = querySchema.parse(Object.fromEntries(searchParams))

    const url = await getSignedUrl(key)

    return NextResponse.json({ url })
  } catch (error) {
    logger.error("GET /api/media/signed-url error:", error)
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}
