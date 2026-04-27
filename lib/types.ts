export type AvatarItem = {
  id: number
  name: string
  avatarPath: string
  voicePath: string
  enable: boolean
  deleted: boolean
  createTime: string
}

export type ScriptItem = {
  id: number
  content: string
  used: boolean
  usedAvatarId: number | null
  avatarName: string | null
  createTime: string
}

export type TaskItem = {
  genTaskId: number
  avatarId: number
  avatarName: string
  avatarPath: string
  voicePath: string
  scriptId: number
  scriptContent: string
  runninghubId: number | null
  runninghubTaskId: number | null
  status: string
  promptTips: string | null
  complete: boolean
  outputPath: string | null
  createTime: string
}
