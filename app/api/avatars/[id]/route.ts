import { NextResponse } from "next/server"

import { getAvatarById, softDeleteAvatar, updateAvatar } from "@/lib/repositories/avatar.repo"
import { ApiError, getErrorMessage } from "@/lib/utils/api"
import { saveAvatarImageFile, saveAvatarVoiceFile } from "@/lib/utils/avatar-upload"
import { avatarIdSchema, avatarUpdateSchema } from "@/lib/validations/avatar.schema"
import logger from "@/lib/utils/logger"

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = avatarIdSchema.parse(await context.params)
    const current = await getAvatarById(params.id)
    if (!current || current.deleted) {
      throw new ApiError("数字人不存在", 404)
    }

    const formData = await request.formData()
    const name = getOptionalTextField(formData, "name")
    const enable = getBooleanField(formData, "enable")
    const avatarFile = getOptionalFileField(formData, "avatarFile")
    const voiceFile = getOptionalFileField(formData, "voiceFile")

    const afterName = name ?? current.name
    const input = avatarUpdateSchema.parse({
      ...(name !== undefined ? { name } : {}),
      ...(enable !== undefined ? { enable } : {}),
      ...(avatarFile ? { avatarPath: await saveAvatarImageFile(avatarFile, afterName) } : {}),
      ...(voiceFile ? { voicePath: await saveAvatarVoiceFile(voiceFile, afterName) } : {}),
    })

    const data = await updateAvatar(params.id, input)
    return NextResponse.json({ data, message: "数字人更新成功" })
  } catch (error) {
    logger.error("PATCH /api/avatars/[id] error:", error)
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
    logger.error("DELETE /api/avatars/[id] error:", error)
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}

function getOptionalTextField(formData: FormData, key: string) {
  const value = formData.get(key)

  if (value === null) {
    return undefined
  }

  if (typeof value !== "string") {
    throw new ApiError("请求参数不正确")
  }

  return value.trim()
}

function getOptionalFileField(formData: FormData, key: string) {
  const value = formData.get(key)

  if (value === null) {
    return undefined
  }

  if (!(value instanceof File) || !value.size) {
    return undefined
  }

  return value
}

function getBooleanField(formData: FormData, key: string) {
  const value = formData.get(key)

  if (value === null) {
    return undefined
  }

  if (value === "true") {
    return true
  }

  if (value === "false") {
    return false
  }

  throw new ApiError("启用状态不正确")
}
