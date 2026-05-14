import { NextResponse } from "next/server"
import { z } from "zod"

import { getRunninghubTaskById } from "@/lib/repositories/runninghub.repo"
import { getRunninghubTaskOutputSRTString } from "@/lib/services/runninghub-task.service"
import { renderVideoWithSubtitles } from "@/lib/services/video-packaging.service"
import { DEFAULT_STYLE } from "@/subtitle-remotion/presets"
import { ApiError, getErrorMessage } from "@/lib/utils/api"
import logger from "@/lib/utils/logger"
import { randomUUID } from "node:crypto"

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = z.object({ id: z.coerce.number().int().positive() }).parse(await context.params)
    const rhTask = await getRunninghubTaskById(params.id)

    if (!rhTask) {
      throw new ApiError("任务不存在", 404)
    }

    if (rhTask.status !== "SUCCESS" || !rhTask.outputPath) {
      throw new ApiError("任务尚未完成，无法进行包装", 400)
    }

    const srtContent = await getRunninghubTaskOutputSRTString(rhTask)
    const outputFileName = `video-${params.id}-${randomUUID()}.mp4`
    const outputCosKey = `packaging/${outputFileName}`

    await renderVideoWithSubtitles({
      videoCosKey: rhTask.outputPath,
      srtContent,
      style: DEFAULT_STYLE,
      outputCosKey,
    })

    return NextResponse.json({ data: { outputPath: outputCosKey }, message: "包装成功" })
  } catch (error) {
    logger.error("POST /api/tasks/[id]/packaging error:", error)
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}
