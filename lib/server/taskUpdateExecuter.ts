import "server-only"

import fs from "node:fs/promises"
import { listNotCompleted, listNotCreated, updateRunninghubTask, RunninghubTaskRepo } from "@/lib/repositories/runninghub.repo"
import { uploadToCos, downloadToTemp } from "@/lib/utils/cos"
import logger from "../utils/logger"

declare global {
  var __backgroundWorkerStarted: boolean | undefined
}

export function startBackgroundWorker() {
  if (globalThis.__backgroundWorkerStarted) {
    return
  }

  globalThis.__backgroundWorkerStarted = true

  void execute()
}

async function execute() {
  console.log("----------------------------------")
  log("开始轮询任务状态")

  while (true) {
    const tasks = await listNotCompleted(1, 10)
    if (tasks.length === 0) {
      log("所有任务成功或没有进行中的任务")
    
      try {
        await taskCreate()
      } catch(error) {
        logError("提交任务到队列失败", error)
      }
      await sleep(10000)
      continue
    }

    log(`当前运行中任务数量：${tasks.length}`)
    for (const task of tasks) {
      const headers = {
        "Authorization": `Bearer ${process.env.API_KEY}`,
        "Content-Type": "application/json"
      }
      const requestBody = {
        taskId: task.taskId,
      }

      let result: { errorCode?: number, errorMessage?: string, status?: string, results?: { nodeId: string, url: string, outputType: string }[] } = {}
      try {
        const response = await fetch("https://www.runninghub.cn/openapi/v2/query", {
          method: "POST",
          headers,
          body: JSON.stringify(requestBody),
        })
        result = await response.json()
      } catch (error) {
        logError(`请求出现错误`, error)
        await sleep(10000)
        continue
      }
      if (result.errorCode) {
        logError(result.errorMessage)
        await updateRunninghubTask(task.id, {
          status: "CANCEL",
          requestBody: JSON.stringify(result)
        })
        continue
      }

      // 下载生成视频并上传到 COS
      let cosKey: string | null = null
      if (result.status === "SUCCESS" && result.results) {
        for (const output of result.results) {
          if (output.nodeId === "131") {
            const today = new Date().toISOString().split("T")[0]
            const extension = output.outputType || "mp4"
            const tempFile = await downloadToTemp(output.url, `.${extension}`)
            cosKey = `videos/${today}/${task.id}.${extension}`
            const buffer = await fs.readFile(tempFile)
            await uploadToCos(cosKey, buffer)
            log(`任务[${task.id}]视频已上传到 COS：[${cosKey}]`)
            break
          }
        }
        if (!cosKey) {
          throw new Error("找不到生成视频输出")
        }
      }

      // 任务状态变化
      if (task.status !== result.status) {
        const complete = result.status === "SUCCESS" || result.status === "FAILED"
        const updateData: Partial<RunninghubTaskRepo> = {
          status: result.status,
          complete: complete
        }
        if (complete) {
          updateData.resultBody = JSON.stringify(result)
        }
        if (result.status === "SUCCESS") {
          updateData.outputPath = cosKey
        }
        await updateRunninghubTask(task.id, updateData)
        log(`任务[${task.id}]已完成，任务状态：[${result.status}]`)

        // 提交新任务到队列
        if (complete) {
          try {
            await taskCreate()
          } catch(error) {
            logError("提交任务到队列失败", error)
          }
        }
      }
    }

    if (tasks.length < Number(process.env.TASK_QUEUE_SIZE || 1)) {
      try {
        await taskCreate()
      } catch(error) {
        logError("提交任务到队列失败", error)
      }
    }

    if (tasks.length > 0) {
      log('休眠中(10s)...')
      await sleep(10000)
    } else {
      log('休眠中(3s)...')
      await sleep(3000)
    }
  }
}

async function taskCreate() {
  const tasks = await listNotCreated(1, 1)

  const headers = {
        "Host": "www.runninghub.cn",
        "Authorization": `Bearer ${process.env.API_KEY}`,
        "Content-Type": "application/json"
  }
  if (tasks.length === 0) {
    return
  }
  const task = tasks[0]
  const response = await fetch("https://www.runninghub.cn/task/openapi/create", {
    method: "POST",
    headers,
    body: JSON.stringify(task.requestBody),
  })
  const result = await response.json()
  if (result.code !== 0) {
    throw new Error(result.msg)
  }

  const resultData = result.data
  await updateRunninghubTask(task.id, {
    taskId: resultData.taskId,
    clientId: resultData.clientId,
    status: resultData.taskStatus,
    promptTips: resultData.promptTips,
  })
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function log(...args: unknown[]) {
  logger.log("[background-worker]", ...args)
}

function logError(...args: unknown[]) {
  logger.error("[background-worker]", ...args)
}
