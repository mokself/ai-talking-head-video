import "server-only"

import fs from "node:fs/promises"
import path from "node:path"
import type { PoolConnection } from "mysql2/promise"

import { withTransaction } from "@/lib/db/mysql"
import { insertRunninghubTask } from "@/lib/repositories/runninghub.repo"
import { markScriptAsUsed, ScriptRepo } from "@/lib/repositories/script.repo"
import { AvatarRepo } from "@/lib/repositories/avatar.repo"
import { createGenTask } from "@/lib/repositories/task.repo"

export async function createRunningHubTask(avatar: AvatarRepo, script: ScriptRepo) {
  const avatarUrl = await uploadFile(avatar.avatarPath)
  const voiceUrl = await uploadFile(avatar.voicePath)
  const scriptContent = script.content

  const nodeInfoList = [
    {
      nodeId: "207",
      fieldName: "image",
      fieldValue: avatarUrl,
    },
    {
      nodeId: "218",
      fieldName: "audio",
      fieldValue: voiceUrl,
    },
    {
      nodeId: "220",
      fieldName: "value",
      fieldValue: scriptContent,
    },
  ]
  const requestBody = JSON.stringify({
    apiKey: process.env.API_KEY,
    workflowId: process.env.WORKFLOW_ID,
    nodeInfoList,
    // instanceType: "plus",
  })

  const taskId = await withTransaction(async (connection: PoolConnection) => {
    const runninghubTask = await insertRunninghubTask(process.env.WORKFLOW_ID!, requestBody, connection)

    if (!runninghubTask) {
      throw new Error("创建 RunningHub 任务记录失败")
    }

    await createGenTask({ avatarId: avatar.id, scriptId: script.id, taskId: runninghubTask.id }, connection)
    await markScriptAsUsed(script.id, avatar.id, connection)
    return runninghubTask.id
  })

  return taskId
}

async function uploadFile(filePath: string) {
  const url = "https://www.runninghub.cn/openapi/v2/media/upload/binary"
  const headers = {
    Authorization: `Bearer ${process.env.API_KEY}`,
  }
  const fileBuffer = await fs.readFile(filePath)
  const fileName = path.basename(filePath)
  const file = new File([fileBuffer], fileName, { type: "application/octet-stream" })

  const formData = new FormData()
  formData.append("file", file)

  const response = await fetch(url, {
    method: "POST",
    headers,
    body: formData,
  })

  if (!response.ok) {
    throw new Error(`Upload failed: ${response.statusText}`)
  }

  const result = await response.json()
  if (result.code !== 0) {
    throw new Error(`Upload failed: ${result.message}`)
  }

  return result.data.download_url
}
