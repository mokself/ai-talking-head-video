import "server-only"

import { withTransaction } from "@/lib/db/mysql"
import { getAvatarById } from "@/lib/repositories/avatar.repo"
import { createScript, getScriptById, markScriptAsUsed } from "@/lib/repositories/script.repo"
import { createGenTask } from "@/lib/repositories/task.repo"
import { ApiError } from "@/lib/utils/api"
import { createTasksPayloadSchema } from "@/lib/validations/task.schema"
import { createRunningHubTask } from "./runninghub-task.service"

export async function createTasks(payload: unknown) {
  const input = createTasksPayloadSchema.parse(payload)

  const createdItems = []

  for (const item of input.items) {
    const avatar = await getAvatarById(item.avatarId)

    if (!avatar || avatar.deleted) {
      throw new ApiError(`数字人 ${item.avatarId} 不存在`, 404)
    }

    if (!avatar.enable) {
      throw new ApiError(`数字人 ${avatar.name} 已禁用，不能创建任务`, 400)
    }

    let script: object
    if (item.mode === "existing") {
      script = await getScriptById(item.scriptId)

      if (!script) {
        throw new ApiError(`文案 ${item.scriptId} 不存在`, 404)
      }
    } else {
      script = await createScript(item.content)

      if (!script) {
        throw new ApiError("创建直填文案失败", 500)
      }
    }

    const taskId = await createRunningHubTask(avatar, script)

    createdItems.push({
      avatarId: item.avatarId,
      scriptId: script.id,
      taskId: taskId,
    })
  }

  return createdItems
}
