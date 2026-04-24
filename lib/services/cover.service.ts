import "server-only"

import crypto from "node:crypto"
import path from "node:path"

import { promises as fs } from "node:fs"
import { spawn } from "node:child_process"

import { getRunninghubTaskById } from "@/lib/repositories/runninghub.repo"
import { ApiError } from "@/lib/utils/api"

const coversDir = path.join(process.cwd(), "public", "generated-covers")
const runningJobs = new Map<string, Promise<string>>()

function buildCoverFilename(taskId: number, outputPath: string) {
  const digest = crypto.createHash("sha1").update(outputPath).digest("hex").slice(0, 12)
  return `${taskId}-${digest}.jpg`
}

async function ensureDir() {
  await fs.mkdir(coversDir, { recursive: true })
}

async function fileExists(filePath: string) {
  try {
    await fs.access(filePath)
    return true
  } catch {
    return false
  }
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

export async function getTaskCoverUrl(id: number) {
  const task = await getRunninghubTaskById(id)

  if (!task) {
    throw new ApiError("任务不存在", 404)
  }

  if (task.status !== "SUCCESS" || !task.outputPath) {
    throw new ApiError("任务尚未生成视频封面", 400)
  }

  await ensureDir()

  const filename = buildCoverFilename(id, task.outputPath)
  const localPath = path.join(coversDir, filename)
  const publicPath = `/generated-covers/${filename}`

  if (await fileExists(localPath)) {
    return publicPath
  }

  const cacheKey = `${id}:${task.outputPath}`
  const existingJob = runningJobs.get(cacheKey)

  if (existingJob) {
    await existingJob
    return publicPath
  }

  const job = runFfmpeg(task.outputPath, localPath)
    .then(() => publicPath)
    .finally(() => {
      runningJobs.delete(cacheKey)
    })

  runningJobs.set(cacheKey, job)
  await job

  return publicPath
}
