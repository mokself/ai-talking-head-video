import "server-only"

import { getAvatarById } from "@/lib/repositories/avatar.repo"
import { createScript, getScriptById, ScriptRepo } from "@/lib/repositories/script.repo"
import { ApiError } from "@/lib/utils/api"
import { createTaskPayloadSchema } from "@/lib/validations/task.schema"
import { createRunningHubTask } from "./runninghub-task.service"

export async function createTask(payload: unknown) {
  const input = createTaskPayloadSchema.parse(payload)

  const avatar = await getAvatarById(input.avatarId)

  if (!avatar || avatar.deleted) {
    throw new ApiError(`数字人 ${input.avatarId} 不存在`, 404)
  }

  if (!avatar.enable) {
    throw new ApiError(`数字人 ${avatar.name} 已禁用，不能创建任务`, 400)
  }

  let script: ScriptRepo
  if (input.mode === "existing") {
    const existingScript = await getScriptById(input.scriptId)

    if (!existingScript) {
      throw new ApiError(`文案 ${input.scriptId} 不存在`, 404)
    }

    if (existingScript.used) {
      throw new ApiError(`文案 ${input.scriptId} 已被使用，不能创建任务`, 400)
    }

    script = existingScript
  } else {
    const createdScript = await createScript(input.content)

    if (!createdScript) {
      throw new ApiError("创建直填文案失败", 500)
    }

    script = createdScript
  }

  const taskId = await createRunningHubTask(avatar, script)

  return {
    avatarId: input.avatarId,
    scriptId: script.id,
    taskId,
  }
}
