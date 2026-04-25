import "server-only"

import fs from "fs/promises"
import path from "path"
import { withTransaction } from "@/lib/db/mysql"
import { insertRunninghubTask } from "@/lib/repositories/runninghub.repo"
import { createGenTask } from "@/lib/repositories/task.repo"
import { markScriptAsUsed } from "@/lib/repositories/script.repo"

export async function createRunningHubTask(avatar: object, script: object) {
    const avatarUrl = await uploadFile(avatar.avatarPath)
    const voiceUrl = await uploadFile(avatar.voicePath)
    const scriptContent = script.content

    const nodeInfoList = [
        {
            "nodeId": "207",
            "fieldName": "image",
            "fieldValue": avatarUrl
        },
        {
            "nodeId": "218",
            "fieldName": "audio",
            "fieldValue": voiceUrl
        },
        {
            "nodeId": "220",
            "fieldName": "value",
            "fieldValue": scriptContent
        }
    ]
    const requestBody = JSON.stringify({
        "apiKey": process.env.API_KEY,
        "workflowId": process.env.WORKFLOW_ID,
        "nodeInfoList": nodeInfoList,
        "instanceType": "plus"
    })

    const taskId = await withTransaction(async (connection: PoolConnection) => {
        const { id: taskId } = await insertRunninghubTask(process.env.WORKFLOW_ID!, requestBody, connection)
        await createGenTask({ avatarId: avatar.id, scriptId: script.id, taskId }, connection)
        await markScriptAsUsed(script.id,avatar.id, connection)
        return taskId
    })

    return taskId
}

/**
 * 上传文件到 RunningHub 平台
 * @param filePath 要上传的文件路径
 * @returns 上传后的文件 URL
 */
async function uploadFile(filePath: string) {
    const url = "https://www.runninghub.cn/openapi/v2/media/upload/binary"
    const headers = {
        "Authorization": `Bearer ${process.env.API_KEY}`,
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