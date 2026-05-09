import { createReadStream, type ReadStream } from "node:fs"
import { access, stat } from "node:fs/promises"
import path from "node:path"

import { ApiError } from "@/lib/utils/api"

const MIME_TYPES: Record<string, string> = {
  ".aac": "audio/aac",
  ".flac": "audio/flac",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".m4a": "audio/mp4",
  ".mp3": "audio/mpeg",
  ".mp4": "video/mp4",
  ".ogg": "audio/ogg",
  ".png": "image/png",
  ".wav": "audio/wav",
  ".webm": "video/webm",
  ".webp": "image/webp",
}

function getMimeType(filePath: string) {
  return MIME_TYPES[path.extname(filePath).toLowerCase()] ?? "application/octet-stream"
}

function toWebStream(nodeStream: ReadStream): ReadableStream {
  return new ReadableStream({
    start(controller) {
      nodeStream.on("data", (chunk: Buffer) => {
        try {
          controller.enqueue(chunk)
        } catch {
          nodeStream.destroy()
        }
      })
      nodeStream.on("end", () => {
        try {
          controller.close()
        } catch {}
      })
      nodeStream.on("error", (err) => {
        try {
          controller.error(err)
        } catch {}
        nodeStream.destroy()
      })
    },
    cancel() {
      nodeStream.destroy()
    },
  })
}

function parseRangeHeader(rangeHeader: string, fileSize: number) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader)
  if (!match) {
    return null
  }

  const startText = match[1]
  const endText = match[2]

  if (!startText && !endText) {
    return null
  }

  if (!startText) {
    const suffixLength = Number(endText)
    if (!Number.isFinite(suffixLength) || suffixLength <= 0) {
      return null
    }

    const start = Math.max(fileSize - suffixLength, 0)
    return { start, end: fileSize - 1 }
  }

  const start = Number(startText)
  const end = endText ? Number(endText) : fileSize - 1

  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end < start || start >= fileSize) {
    return null
  }

  return {
    start,
    end: Math.min(end, fileSize - 1),
  }
}

export async function createLocalMediaResponse(request: Request, filePath: string) {
  try {
    await access(filePath)
  } catch {
    throw new ApiError("文件不存在", 404)
  }

  const fileStat = await stat(filePath)
  if (!fileStat.isFile()) {
    throw new ApiError("文件不存在", 404)
  }

  const mimeType = getMimeType(filePath)
  const rangeHeader = request.headers.get("range")

  if (rangeHeader) {
    const range = parseRangeHeader(rangeHeader, fileStat.size)
    if (!range) {
      return new Response(null, {
        status: 416,
        headers: {
          "Accept-Ranges": "bytes",
          "Content-Range": `bytes */${fileStat.size}`,
        },
      })
    }

    const stream = createReadStream(filePath, { start: range.start, end: range.end })
    const webStream = toWebStream(stream)
    return new Response(webStream, {
      status: 206,
      headers: {
        "Accept-Ranges": "bytes",
        "Cache-Control": "private, max-age=60",
        "Content-Length": String(range.end - range.start + 1),
        "Content-Range": `bytes ${range.start}-${range.end}/${fileStat.size}`,
        "Content-Type": mimeType,
      },
    })
  }

  const stream = createReadStream(filePath)
  const webStream = toWebStream(stream)
  return new Response(webStream, {
    headers: {
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, max-age=60",
      "Content-Length": String(fileStat.size),
      "Content-Type": mimeType,
    },
  })
}

export function ffmpegPath(path: string) {
  return path.replace(/\\/g, "/").replace(/^([A-Z]):/, '$1\\\\:')
}
