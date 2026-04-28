import { NextResponse } from "next/server"

import { getTaskCoverUrl } from "@/lib/services/cover.service"
import { getErrorMessage } from "@/lib/utils/api"
import { z } from "zod"
import logger from "@/lib/utils/logger"

const paramsSchema = z.object({
  id: z.coerce.number().int().positive(),
})

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = paramsSchema.parse(await context.params)
    const coverUrl = await getTaskCoverUrl(params.id)

    return NextResponse.json({ data: { coverUrl } })
  } catch (error) {
    logger.error("GET /api/tasks/[id]/cover error:", error)
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}
