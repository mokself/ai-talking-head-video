import { NextResponse } from "next/server"

import { getTaskCoverPath } from "@/lib/services/cover.service"
import { getErrorMessage } from "@/lib/utils/api"
import { createCOSMediaResponse } from "@/lib/utils/media"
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
    const cosKey = await getTaskCoverPath(params.id)

    return createCOSMediaResponse(cosKey)
  } catch (error) {
    logger.error("GET /api/tasks/[id]/cover error:", error)
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}
