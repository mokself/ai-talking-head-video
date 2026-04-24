import { z } from "zod"

export const scriptPayloadSchema = z.object({
  content: z.string().trim().min(1, "文案不能为空").max(20000, "文案不能超过 20000 个字符"),
})

export const scriptIdSchema = z.object({
  id: z.coerce.number().int().positive(),
})
