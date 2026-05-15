import path from "node:path"
import { randomUUID } from "node:crypto"

import { ApiError } from "@/lib/utils/api"
import { uploadToCos } from "@/lib/utils/cos"

const MAX_IMAGE_SIZE = 10 * 1024 * 1024
const MAX_VOICE_SIZE = 20 * 1024 * 1024

const imageMimeTypes = new Set(["image/png", "image/jpeg", "image/webp"])
const imageExtensions = new Set([".png", ".jpg", ".jpeg", ".webp"])
const voiceMimeTypes = new Set(["audio/mpeg", "audio/wav", "audio/x-wav", "audio/mp4", "audio/ogg", "audio/x-m4a"])
const voiceExtensions = new Set([".mp3", ".wav", ".m4a", ".ogg"])

export async function saveAvatarImageFile(file: File, dirPrefix = "") {
  return saveUploadedFile({
    file,
    cosPrefix: `avatars${dirPrefix ? `/${dirPrefix}` : ''}`,
    mimeTypes: imageMimeTypes,
    extensions: imageExtensions,
    maxSize: MAX_IMAGE_SIZE,
    fieldLabel: "数字人形象图片",
  })
}

export async function saveAvatarVoiceFile(file: File, dirPrefix = "") {
  return saveUploadedFile({
    file,
    cosPrefix: `voices${dirPrefix ? `/${dirPrefix}` : ''}`,
    mimeTypes: voiceMimeTypes,
    extensions: voiceExtensions,
    maxSize: MAX_VOICE_SIZE,
    fieldLabel: "数字人声音",
  })
}

type SaveUploadedFileOptions = {
  file: File
  cosPrefix: string
  mimeTypes: Set<string>
  extensions: Set<string>
  maxSize: number
  fieldLabel: string
}

async function saveUploadedFile({
  file,
  cosPrefix,
  mimeTypes,
  extensions,
  maxSize,
  fieldLabel,
}: SaveUploadedFileOptions) {
  validateUpload(file, mimeTypes, extensions, maxSize, fieldLabel)

  const extension = path.extname(file.name).toLowerCase()
  const fileName = `${Date.now()}-${randomUUID()}${extension}`
  const cosKey = `${cosPrefix}/${fileName}`
  const buffer = Buffer.from(await file.arrayBuffer())

  await uploadToCos(cosKey, buffer)

  return cosKey
}

function validateUpload(
  file: File,
  mimeTypes: Set<string>,
  extensions: Set<string>,
  maxSize: number,
  fieldLabel: string
) {
  if (!file.size) {
    throw new ApiError(`${fieldLabel}不能为空`)
  }

  if (file.size > maxSize) {
    throw new ApiError(`${fieldLabel}大小不能超过 ${Math.floor(maxSize / 1024 / 1024)}MB`)
  }

  const extension = path.extname(file.name).toLowerCase()
  if (!extensions.has(extension)) {
    throw new ApiError(`${fieldLabel}格式不支持`)
  }

  if (file.type && !mimeTypes.has(file.type)) {
    throw new ApiError(`${fieldLabel}格式不支持`)
  }
}
