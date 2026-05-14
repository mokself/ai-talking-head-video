import path from "node:path"
import { randomUUID } from "node:crypto"

import { ApiError } from "@/lib/utils/api"
import { uploadToCos, deleteFromCos } from "@/lib/utils/cos"

const MAX_BGM_SIZE = 20 * 1024 * 1024

const bgmMimeTypes = new Set([
  "audio/mpeg",
  "audio/wav",
  "audio/x-wav",
  "audio/mp4",
  "audio/ogg",
  "audio/x-m4a",
  "audio/flac",
  "audio/aac",
])

const bgmExtensions = new Set([".mp3", ".wav", ".m4a", ".ogg", ".flac", ".aac"])

export async function saveBgmFile(file: File) {
  if (!file.size) {
    throw new ApiError("BGM 文件不能为空")
  }

  if (file.size > MAX_BGM_SIZE) {
    throw new ApiError(`BGM 文件大小不能超过 ${Math.floor(MAX_BGM_SIZE / 1024 / 1024)}MB`)
  }

  const extension = path.extname(file.name).toLowerCase()
  if (!bgmExtensions.has(extension)) {
    throw new ApiError("BGM 格式不支持，请上传 mp3、wav、m4a、ogg、flac 或 aac 格式")
  }

  if (file.type && !bgmMimeTypes.has(file.type)) {
    throw new ApiError("BGM 格式不支持")
  }

  const fileName = `${Date.now()}-${randomUUID()}${extension}`
  const cosKey = `bgm/${fileName}`
  const buffer = Buffer.from(await file.arrayBuffer())

  await uploadToCos(cosKey, buffer)

  return {
    filePath: cosKey,
    fileName,
    originalName: file.name,
    fileSize: file.size,
  }
}

export async function deleteBgmFile(cosKey: string) {
  try {
    await deleteFromCos(cosKey)
  } catch {
    // File may already be deleted
  }
}
