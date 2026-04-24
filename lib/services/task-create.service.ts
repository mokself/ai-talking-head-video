import "server-only"

import { withTransaction } from "@/lib/db/mysql"
import { getAvatarById } from "@/lib/repositories/avatar.repo"
import { createScript, getScriptById, markScriptAsUsed } from "@/lib/repositories/script.repo"
import { createGenTask } from "@/lib/repositories/task.repo"
import { ApiError } from "@/lib/utils/api"
import { createTasksPayloadSchema } from "@/lib/validations/task.schema"

export async function createTasks(payload: unknown) {
  const input = createTasksPayloadSchema.parse(payload)

  return withTransaction(async (connection) => {
    const createdItems = []

    for (const item of input.items) {
      const avatar = await getAvatarById(item.avatarId, connection)

      if (!avatar || avatar.deleted) {
        throw new ApiError(`数字人 ${item.avatarId} 不存在`, 404)
      }

      if (!avatar.enable) {
        throw new ApiError(`数字人 ${avatar.name} 已禁用，不能创建任务`, 400)
      }

      let scriptId: number

      if (item.mode === "existing") {
        const script = await getScriptById(item.scriptId, connection)

        if (!script) {
          throw new ApiError(`文案 ${item.scriptId} 不存在`, 404)
        }

        scriptId = script.id
      } else {
        const script = await createScript(item.content, connection)

        if (!script) {
          throw new ApiError("创建直填文案失败", 500)
        }

        scriptId = script.id
      }

      const genTaskId = await createGenTask(
        {
          avatarId: item.avatarId,
          scriptId,
          taskId: item.taskId,
        },
        connection
      )

      await markScriptAsUsed(scriptId, item.avatarId, connection)

      createdItems.push({
        genTaskId,
        avatarId: item.avatarId,
        scriptId,
        taskId: item.taskId,
      })
    }

    return createdItems
  })
}
