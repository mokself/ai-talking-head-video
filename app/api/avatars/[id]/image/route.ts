import { getAvatarById } from "@/lib/repositories/avatar.repo"
import { createLocalMediaResponse } from "@/lib/utils/media"
import { getErrorMessage } from "@/lib/utils/api"
import { avatarIdSchema } from "@/lib/validations/avatar.schema"
import { NextResponse } from "next/server"
import logger from "@/lib/utils/logger"

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = avatarIdSchema.parse(await context.params)
    const avatar = await getAvatarById(params.id)

    if (!avatar || avatar.deleted) {
      return NextResponse.json({ message: "数字人不存在" }, { status: 404 })
    }

    return createLocalMediaResponse(request, avatar.avatarPath)
  } catch (error) {
    logger.error("GET /api/avatars/[id]/image error:", error)
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}
