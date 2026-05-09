import { NextResponse } from "next/server"
import { z } from "zod"

import { getRunninghubTaskById } from "@/lib/repositories/runninghub.repo"
import { getRunninghubTaskOutputSRTString } from "@/lib/services/runninghub-task.service"
import { ApiError, getErrorMessage } from "@/lib/utils/api"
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
    const rhTask = await getRunninghubTaskById(params.id)

    if (!rhTask) {
      throw new ApiError("任务不存在", 404)
    }

    if (rhTask.status !== "SUCCESS" || !rhTask.outputPath) {
      throw new ApiError("任务尚未完成", 400)
    }

    const srt = await getRunninghubTaskOutputSRTString(rhTask)

    return NextResponse.json({ data: { srt }, message: "success" })
  } catch (error) {
    logger.error("GET /api/tasks/[id]/srt error:", error)
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}
