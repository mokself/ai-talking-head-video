import { NextResponse } from "next/server"
import { z } from "zod"

import { getBgmById, deleteBgm } from "@/lib/repositories/bgm.repo"
import { deleteBgmFile } from "@/lib/utils/bgm-upload"
import { ApiError, getErrorMessage } from "@/lib/utils/api"
import logger from "@/lib/utils/logger"

const paramsSchema = z.object({
  id: z.coerce.number().int().positive(),
})

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = paramsSchema.parse(await context.params)
    const bgm = await getBgmById(params.id)

    if (!bgm) {
      throw new ApiError("BGM 不存在", 404)
    }

    await deleteBgmFile(bgm.filePath)
    await deleteBgm(params.id)

    return NextResponse.json({ message: "删除成功" })
  } catch (error) {
    logger.error("DELETE /api/bgm/[id] error:", error)
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}
