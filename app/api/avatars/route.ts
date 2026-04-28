import { NextResponse } from "next/server"

import { createAvatar, listAvatars } from "@/lib/repositories/avatar.repo"
import { avatarPayloadSchema } from "@/lib/validations/avatar.schema"
import { ApiError, getErrorMessage } from "@/lib/utils/api"
import { saveAvatarImageFile, saveAvatarVoiceFile } from "@/lib/utils/avatar-upload"
import logger from "@/lib/utils/logger"

const DEFAULT_PAGE = 1
const DEFAULT_PAGE_SIZE = 10
const MAX_PAGE_SIZE = 50

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const page = getPositiveInteger(searchParams.get("page"), DEFAULT_PAGE)
    const pageSize = getPageSize(searchParams.get("pageSize"))
    const enable = getOptionalBooleanField(searchParams.get("enable"))
    const { data, total } = await listAvatars({ page, pageSize, enable })
    const totalPages = Math.max(1, Math.ceil(total / pageSize))

    return NextResponse.json({
      data,
      pagination: {
        page,
        pageSize,
        total,
        totalPages,
      },
    })
  } catch (error) {
    logger.error("GET /api/avatars error:", error)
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
    const voiceFile = getRequiredFileField(formData, "voiceFile", "请上传数字人声音")

    const input = avatarPayloadSchema.parse({
      name,
      avatarPath: await saveAvatarImageFile(avatarFile, name),
      voicePath: await saveAvatarVoiceFile(voiceFile, name),
      enable,
    })
    const data = await createAvatar(input)

    return NextResponse.json({ data, message: "数字人创建成功" }, { status: 201 })
  } catch (error) {
    logger.error("POST /api/avatars error:", error)
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}

function getPositiveInteger(value: string | null, fallback: number) {
  if (!value) {
    return fallback
  }

  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new ApiError("分页参数不正确")
  }

  return parsed
}

function getPageSize(value: string | null) {
  const pageSize = getPositiveInteger(value, DEFAULT_PAGE_SIZE)

  if (pageSize > MAX_PAGE_SIZE) {
    throw new ApiError(`每页数量不能超过 ${MAX_PAGE_SIZE}`)
  }

  return pageSize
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

function getOptionalBooleanField(value: string | null) {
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
