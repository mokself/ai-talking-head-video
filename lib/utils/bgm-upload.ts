import { mkdir, writeFile, unlink, stat } from "node:fs/promises"
import path from "node:path"
import { randomUUID } from "node:crypto"

import { ApiError } from "@/lib/utils/api"

const BGM_UPLOAD_DIR = process.env.BGM_PATH || path.join(process.cwd(), "output", "bgm")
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

  await mkdir(BGM_UPLOAD_DIR, { recursive: true })

  const fileName = `${Date.now()}-${randomUUID()}${extension}`
  const filePath = path.join(BGM_UPLOAD_DIR, fileName)
  const buffer = Buffer.from(await file.arrayBuffer())

  await writeFile(filePath, buffer)

  return {
    filePath,
    fileName,
    originalName: file.name,
    fileSize: file.size,
  }
}

export async function deleteBgmFile(filePath: string) {
  try {
    await unlink(filePath)
  } catch {
    // File may already be deleted
  }
}

export async function getBgmFileSize(filePath: string) {
  try {
    const fileStat = await stat(filePath)
    return fileStat.size
  } catch {
    return 0
  }
}

export { BGM_UPLOAD_DIR }
