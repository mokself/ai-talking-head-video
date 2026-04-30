import "server-only"

import { spawn } from "node:child_process"
import { unlink, writeFile } from "node:fs/promises"
import path from "node:path"

export async function addSubtitleToVideo(srtContent: string, videoPath: string) {
  const dir = path.dirname(videoPath)
  const ext = path.extname(videoPath)
  const basename = path.basename(videoPath, ext)
  const srtPath = path.join(dir, `${basename}.srt`)
  const outputPath = path.join(dir, `${basename}_subtitled${ext}`)

  await writeFile(srtPath, srtContent, "utf-8")

  try {
    await new Promise<void>((resolve, reject) => {
      const ffmpeg = spawn("ffmpeg", [
        "-y",
        "-i",
        videoPath,
        "-vf",
        `subtitles=${srtPath.replace(/\\/g, "/")}`,
        "-c:a",
        "copy",
        outputPath,
      ])

      let stderr = ""
      ffmpeg.stderr.on("data", (chunk) => {
        stderr += chunk.toString()
      })

      ffmpeg.on("error", reject)
      ffmpeg.on("close", (code) => {
        if (code === 0) {
          resolve()
          return
        }
        reject(new Error(stderr || "ffmpeg 字幕合成失败"))
      })
    })
  } finally {
    await unlink(srtPath).catch(() => {})
  }

  return outputPath
}