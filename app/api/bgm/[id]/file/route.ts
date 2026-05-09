import { z } from "zod"

import { getBgmById } from "@/lib/repositories/bgm.repo"
import { createLocalMediaResponse } from "@/lib/utils/media"
import { ApiError, getErrorMessage } from "@/lib/utils/api"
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
    const bgm = await getBgmById(params.id)

    if (!bgm) {
      throw new ApiError("BGM 不存在", 404)
    }

    return createLocalMediaResponse(request, bgm.filePath)
  } catch (error) {
    logger.error("GET /api/bgm/[id]/file error:", error)
    const { status, message } = getErrorMessage(error)
    return new Response(JSON.stringify({ message }), {
      status,
      headers: { "Content-Type": "application/json" },
    })
  }
}
