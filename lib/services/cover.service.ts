import "server-only"

import crypto from "node:crypto"
import fs from "node:fs/promises"

import { getRunninghubTaskById } from "@/lib/repositories/runninghub.repo"
import { ApiError } from "@/lib/utils/api"
import { getSignedUrl, downloadToTemp, uploadToCos } from "@/lib/utils/cos"
import { spawn } from "node:child_process"
import path from "node:path"
import os from "node:os"

function buildCoverCosKey(taskId: number, outputPath: string) {
  const digest = crypto.createHash("sha1").update(outputPath).digest("hex").slice(0, 12)
  return `covers/${taskId}-${digest}.jpg`
}

async function runFfmpeg(inputPath: string, outputPath: string) {
  await new Promise<void>((resolve, reject) => {
    const ffmpeg = spawn("ffmpeg", [
      "-y",
      "-i",
      inputPath,
      "-ss",
      "00:00:01",
      "-frames:v",
      "1",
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

      reject(new Error(stderr || "ffmpeg 执行失败"))
    })
  })
}

export async function getTaskCoverPath(id: number) {
  const task = await getRunninghubTaskById(id)

  if (!task) {
    throw new ApiError("任务不存在", 404)
  }

  if (task.status !== "SUCCESS" || !task.outputPath) {
    throw new ApiError("任务尚未生成视频封面", 400)
  }

  const coverCosKey = buildCoverCosKey(id, task.outputPath)

  // 从 COS 下载视频到临时文件
  const videoSignedUrl = await getSignedUrl(task.outputPath)
  const videoExt = path.extname(task.outputPath)
  const localVideoPath = await downloadToTemp(videoSignedUrl, videoExt)

  // 用 ffmpeg 生成封面到临时文件
  const tempCoverPath = path.join(os.tmpdir(), "ai-video-cos", `${crypto.randomUUID()}.jpg`)
  await fs.mkdir(path.dirname(tempCoverPath), { recursive: true })
  await runFfmpeg(localVideoPath, tempCoverPath)

  // 上传封面到 COS
  const coverBuffer = await fs.readFile(tempCoverPath)
  await uploadToCos(coverCosKey, coverBuffer)

  return coverCosKey
}
