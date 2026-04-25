import { NextResponse } from "next/server"

import { createAvatar, listAvatars } from "@/lib/repositories/avatar.repo"
import { avatarPayloadSchema } from "@/lib/validations/avatar.schema"
import { ApiError, getErrorMessage } from "@/lib/utils/api"
import { saveAvatarImageFile, saveAvatarVoiceFile } from "@/lib/utils/avatar-upload"

export async function GET() {
  try {
    const data = await listAvatars()
    return NextResponse.json({ data })
  } catch (error) {
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData()
    const name = getRequiredTextField(formData, "name", "名称不能为空")
    const enable = getBooleanField(formData, "enable") ?? true
    const avatarFile = getRequiredFileField(formData, "avatarFile", "请上传数字人图片")
    const voiceFile = getRequiredFileField(formData, "voiceFile", "请上传数字人语音")

    const input = avatarPayloadSchema.parse({
      name,
      avatarPath: await saveAvatarImageFile(avatarFile),
      voicePath: await saveAvatarVoiceFile(voiceFile),
      enable,
    })
    const data = await createAvatar(input)

    return NextResponse.json({ data, message: "数字人创建成功" }, { status: 201 })
  } catch (error) {
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}

function getRequiredTextField(formData: FormData, key: string, message: string) {
  const value = formData.get(key)

  if (typeof value !== "string" || !value.trim()) {
    throw new ApiError(message)
  }

  return value.trim()
}

function getRequiredFileField(formData: FormData, key: string, message: string) {
  const value = formData.get(key)

  if (!(value instanceof File)) {
    throw new ApiError(message)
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
