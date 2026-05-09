import { NextResponse } from "next/server"
import { z } from "zod"

import { getRunninghubTaskById, updateRunninghubTask } from "@/lib/repositories/runninghub.repo"
import { cancelRunninghubTask } from "@/lib/services/runninghub-task.service"
import { ApiError, getErrorMessage } from "@/lib/utils/api"
import logger from "@/lib/utils/logger"

const paramsSchema = z.object({
  id: z.coerce.number().int().positive(),
})

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = paramsSchema.parse(await context.params)
    const rhTask = await getRunninghubTaskById(params.id)

    if (!rhTask) {
      throw new ApiError("任务不存在", 404)
    }

    if (rhTask.status === "SUCCESS" || rhTask.status === "CANCEL") {
      throw new ApiError("任务已完成或已取消，无法操作", 400)
    }

    if (rhTask.taskId) {
      await cancelRunninghubTask(String(rhTask.taskId))
    }

    await updateRunninghubTask(rhTask.id, { status: "CANCEL" })

    return NextResponse.json({ message: "任务已取消" })
  } catch (error) {
    logger.error("POST /api/tasks/[id]/cancel error:", error)
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}
