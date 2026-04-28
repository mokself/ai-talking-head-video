import { NextResponse } from "next/server"

import { deleteScript, getScriptById } from "@/lib/repositories/script.repo"
import { ApiError, getErrorMessage } from "@/lib/utils/api"
import { scriptIdSchema } from "@/lib/validations/script.schema"
import logger from "@/lib/utils/logger"

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = scriptIdSchema.parse(await context.params)
    const script = await getScriptById(params.id)

    if (!script) {
      throw new ApiError("文案不存在", 404)
    }

    if (script.used) {
      throw new ApiError("已被使用的文案不能删除", 400)
    }

    await deleteScript(params.id)

    return NextResponse.json({ message: "文案删除成功" })
  } catch (error) {
    logger.error("DELETE /api/scripts/[id] error:", error)
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}
