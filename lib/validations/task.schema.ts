import { z } from "zod"

export const existingScriptTaskSchema = z.object({
  mode: z.literal("existing"),
  avatarId: z.coerce.number().int().positive(),
  scriptId: z.coerce.number().int().positive(),
  taskId: z.coerce.number().int().positive(),
})

export const directScriptTaskSchema = z.object({
  mode: z.literal("direct"),
  avatarId: z.coerce.number().int().positive(),
  content: z.string().trim().min(1, "直填文案不能为空").max(20000, "直填文案不能超过 20000 个字符"),
  taskId: z.coerce.number().int().positive(),
})

export const createTasksPayloadSchema = z.object({
  items: z.array(z.discriminatedUnion("mode", [existingScriptTaskSchema, directScriptTaskSchema])).min(1, "至少创建一个任务"),
})
