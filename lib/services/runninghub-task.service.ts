import "server-only"

import fs from "node:fs/promises"
import https from "node:https"
import path from "node:path"

import {insertRunninghubTask, RunninghubTaskRepo } from "@/lib/repositories/runninghub.repo"
import { markScriptAsUsed, ScriptRepo } from "@/lib/repositories/script.repo"
import { AvatarRepo } from "@/lib/repositories/avatar.repo"
import { createGenTask } from "@/lib/repositories/task.repo"
import { getClient } from "@/lib/db/postgres"
import { downloadToTemp } from "@/lib/utils/cos"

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

  const client = getClient()
  await client.connect()
  try {
    await client.query("BEGIN")
    const runninghubTask = await insertRunninghubTask(process.env.WORKFLOW_ID!, requestBody, client)

    if (!runninghubTask) {
      throw new Error("创建 RunningHub 任务记录失败")
    }

    await createGenTask({ avatarId: avatar.id, scriptId: script.id, taskId: runninghubTask.id }, client)
    await markScriptAsUsed(script.id, avatar.id, client)

    await client.query("COMMIT")
    return runninghubTask.id
  } catch (error) {
    await client.query("ROLLBACK")
    throw error
  } finally {
    await client.end()
  }
}

async function uploadFile(cosKey: string) {
  const url = "https://www.runninghub.cn/openapi/v2/media/upload/binary"
  const headers = {
    Authorization: `Bearer ${process.env.API_KEY}`,
  }
  // 从 COS 下载到临时文件
  const { getSignedUrl } = await import("@/lib/utils/cos")
  const signedUrl = await getSignedUrl(cosKey)
  const ext = path.extname(cosKey)
  const tempFile = await downloadToTemp(signedUrl, ext)
  const fileBuffer = await fs.readFile(tempFile)
  const fileName = path.basename(cosKey)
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

export async function getRunninghubTaskOutputSRTString(rhTask: RunninghubTaskRepo) {
  const timestampWords = await getRunninghubTaskTimestampWords(rhTask)

  // 解析时间戳和文本，生成 SRT 字幕内容
  const lines = timestampWords.trim().split("\n").filter(Boolean)
  let srtContent = ""
  let index = 1
  for (const line of lines) {
    // 提取时间 (start, end)
    const timeMatch = line.match(/\(([\d.]+),\s*([\d.]+)\)/);
    if (!timeMatch) continue;

    const start = parseFloat(timeMatch[1]);
    const end = parseFloat(timeMatch[2]);
    const text = line.replace(/\([\d.,\s]+\)/, '').replace(/^[\s,.，。、！!？?;；:：\-—…~]+|[\s,.，。、！!？?;；:：\-—…~]+$/g, '').trim();

    // 拼接 SRT
    srtContent += `${index}\n`;
    srtContent += `${formatTime(start)} --> ${formatTime(end)}\n`;
    srtContent += `${text}\n\n`;
    index++;
  }
  return srtContent
}

async function getRunninghubTaskTimestampWords(rhTask: RunninghubTaskRepo) {
  if (rhTask.status !== "SUCCESS" || !rhTask.resultBody) {
    throw new Error(`RunningHub 任务未完成或结果为空，ID: ${rhTask.id}`)
  }
  const result = rhTask.resultBody as { results?: Array<{ nodeId: string, url: string }> }
  if (!result.results || !Array.isArray(result.results)) {
    throw new Error(`RunningHub 任务结果格式不正确，ID: ${rhTask.id}`)
  }

  for (const output of result.results) {
    if (output.nodeId === "240") {
      return await new Promise<string>((resolve, reject) => {
        https.get(output.url, (res) => {
          let content = ""
          res.on("data", (chunk) => {
            content += chunk
          })
          res.on("end", () => {
            resolve(content)
          })
        }).on("error", (err) => {
          reject(err)
        })
      })
    }
  }
  throw new Error(`RunningHub 任务结果中未找到输出，ID: ${rhTask.id}`)
}

// 秒数 → SRT 时间格式 00:00:00,000
function formatTime(sec: number) {
  const ms = Math.floor((sec % 1) * 1000);
  const s = Math.floor(sec);
  const h = String(Math.floor(s / 3600)).padStart(2, '0');
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const sSec = String(s % 60).padStart(2, '0');
  const mSec = String(ms).padStart(3, '0');
  return `${h}:${m}:${sSec},${mSec}`;
}

export async function cancelRunninghubTask(taskId: string) {
  const headers = {
    Host: "www.runninghub.cn",
    Authorization: `Bearer ${process.env.API_KEY}`,
    "Content-Type": "application/json"
  }
  const requestBody = {
    apiKey: process.env.API_KEY,
    taskId,
  }
  const response = await fetch("https://www.runninghub.cn/task/openapi/cancel", {
    method: "POST",
    headers,
    body: JSON.stringify(requestBody),
  })
  const result = await response.json()
  if (result.code !== 0) {
    throw new Error(`取消任务失败: ${result.message}`)
  }
}
