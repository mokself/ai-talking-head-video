import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"
import { randomUUID } from "node:crypto"

import { ApiError } from "@/lib/utils/api"

const IMAGE_UPLOAD_DIR = process.env.AVATAR_PATH || process.cwd()
const VOICE_UPLOAD_DIR = process.env.VOICE_PATH || process.cwd()
const MAX_IMAGE_SIZE = 10 * 1024 * 1024
const MAX_VOICE_SIZE = 20 * 1024 * 1024

const imageMimeTypes = new Set(["image/png", "image/jpeg", "image/webp"])
const imageExtensions = new Set([".png", ".jpg", ".jpeg", ".webp"])
const voiceMimeTypes = new Set(["audio/mpeg", "audio/wav", "audio/x-wav", "audio/mp4", "audio/ogg", "audio/x-m4a"])
const voiceExtensions = new Set([".mp3", ".wav", ".m4a", ".ogg"])

export async function saveAvatarImageFile(file: File, dirPefix = "") {
  return saveUploadedFile({
    file,
    directory: path.join(IMAGE_UPLOAD_DIR, dirPefix),
    mimeTypes: imageMimeTypes,
    extensions: imageExtensions,
    maxSize: MAX_IMAGE_SIZE,
    fieldLabel: "数字人形象图片",
  })
}

export async function saveAvatarVoiceFile(file: File, dirPefix = "") {
  return saveUploadedFile({
    file,
    directory: path.join(VOICE_UPLOAD_DIR, dirPefix),
    mimeTypes: voiceMimeTypes,
    extensions: voiceExtensions,
    maxSize: MAX_VOICE_SIZE,
    fieldLabel: "数字人声音",
  })
}

type SaveUploadedFileOptions = {
  file: File
  directory: string
  mimeTypes: Set<string>
  extensions: Set<string>
  maxSize: number
  fieldLabel: string
}

async function saveUploadedFile({
  file,
  directory,
  mimeTypes,
  extensions,
  maxSize,
  fieldLabel,
}: SaveUploadedFileOptions) {
  validateUpload(file, mimeTypes, extensions, maxSize, fieldLabel)

  await mkdir(directory, { recursive: true })

  const extension = path.extname(file.name).toLowerCase()
  const fileName = `${Date.now()}-${randomUUID()}${extension}`
  const filePath = path.join(directory, fileName)
  const buffer = Buffer.from(await file.arrayBuffer())

  await writeFile(filePath, buffer)

  return filePath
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
