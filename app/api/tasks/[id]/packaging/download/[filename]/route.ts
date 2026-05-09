import { z } from "zod"
import path from "node:path"

import { createLocalMediaResponse } from "@/lib/utils/media"
import { getErrorMessage } from "@/lib/utils/api"
import logger from "@/lib/utils/logger"

const paramsSchema = z.object({
  id: z.coerce.number().int().positive(),
  filename: z.string().regex(/^video-\d+-[\w-]+\.mp4$/),
})

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string; filename: string }> }
) {
  try {
    const params = paramsSchema.parse(await context.params)
    const filePath = path.join(process.env.PACKAGING_OUTPUT_PATH || process.cwd(), params.filename)

    return createLocalMediaResponse(request, filePath)
  } catch (error) {
    logger.error("GET /api/tasks/[id]/packaging/download/[filename] error:", error)
    const { status, message } = getErrorMessage(error)
    return new Response(JSON.stringify({ message }), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
