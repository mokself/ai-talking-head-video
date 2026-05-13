export type BitLike = 0 | 1 | boolean | Buffer | null

export function bitToBoolean(value: BitLike) {
  if (typeof value === "boolean") {
    return value
  }

  if (typeof value === "number") {
    return value === 1
  }

  if (Buffer.isBuffer(value)) {
    return value[0] === 1
  }

  return false
}

export type AvatarRecord = {
  id: number
  name: string
  avatar_path: string
  voice_path: string
  enable: BitLike
  deleted?: BitLike
  create_time: string
}

export type VideoScriptRecord = {
  id: number
  content: string
  used: BitLike
  used_avatar_id: number | null
  avatar_name?: string | null
  create_time: string
}

export type GenTaskRecord = {
  id: number
  avatar_id: number
  script_id: number
  task_id: number
  create_time: string
}

export type RunninghubTaskRecord = {
  id: number
  task_id: number | null
  workflow_id: string
  client_id: string | null
  status: string
  prompt_tips: string | null
  request_body: string | null
  result_body: string | null
  complete: BitLike
  output_path: string | null
  create_time: string
}

export interface BgmRecord {
  id: number
  name: string
  filePath: string
  duration: number
  fileSize: number
  createTime: string
}

export type TaskListItem = {
  gen_task_id: number
  avatar_id: number
  avatar_name: string
  avatar_path: string
  voice_path: string
  script_id: number
  script_content: string
  runninghub_id: number | null
  runninghub_task_id: number | null
  status: string | null
  prompt_tips: string | null
  complete: BitLike
  output_path: string | null
  create_time: string
}
