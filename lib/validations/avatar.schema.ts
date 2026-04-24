import { z } from "zod"

export const avatarPayloadSchema = z.object({
  name: z.string().trim().min(1, "名称不能为空").max(255, "名称不能超过 255 个字符"),
  avatarPath: z.string().trim().min(1, "数字人图片路径不能为空").max(2000, "数字人图片路径不能超过 2000 个字符"),
  voicePath: z.string().trim().min(1, "数字人声音路径不能为空").max(2000, "数字人声音路径不能超过 2000 个字符"),
  enable: z.boolean().optional().default(true),
})

export const avatarUpdateSchema = avatarPayloadSchema.partial().extend({
  enable: z.boolean().optional(),
})

export const avatarIdSchema = z.object({
  id: z.coerce.number().int().positive(),
})
