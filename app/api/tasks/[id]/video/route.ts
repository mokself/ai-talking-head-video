import { NextResponse } from "next/server"
import { z } from "zod"

import { getRunninghubTaskById } from "@/lib/repositories/runninghub.repo"
import { getErrorMessage } from "@/lib/utils/api"
import { createLocalMediaResponse } from "@/lib/utils/media"
import logger from "@/lib/utils/logger"

const paramsSchema = z.object({
  id: z.coerce.number().int().positive(),
})

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = paramsSchema.parse(await context.params)
    const task = await getRunninghubTaskById(params.id)

    if (!task || !task.outputPath) {
      return NextResponse.json({ message: "视频不存在" }, { status: 404 })
    }

    return createLocalMediaResponse(request, task.outputPath)
  } catch (error) {
    logger.error("GET /api/tasks/[id]/video error:", error)
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}
