import { NextResponse } from "next/server"

import { getAvatarById, softDeleteAvatar, updateAvatar } from "@/lib/repositories/avatar.repo"
import { ApiError, getErrorMessage } from "@/lib/utils/api"
import { avatarIdSchema, avatarUpdateSchema } from "@/lib/validations/avatar.schema"

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = avatarIdSchema.parse(await context.params)
    const json = await request.json()
    const input = avatarUpdateSchema.parse(json)

    const current = await getAvatarById(params.id)
    if (!current || current.deleted) {
      throw new ApiError("数字人不存在", 404)
    }

    const data = await updateAvatar(params.id, input)
    return NextResponse.json({ data, message: "数字人更新成功" })
  } catch (error) {
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = avatarIdSchema.parse(await context.params)
    const current = await getAvatarById(params.id)

    if (!current || current.deleted) {
      throw new ApiError("数字人不存在", 404)
    }

    await softDeleteAvatar(params.id)

    return NextResponse.json({ message: "数字人删除成功" })
  } catch (error) {
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}
