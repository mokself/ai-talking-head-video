import { NextResponse } from "next/server"

import { getTaskCoverPath } from "@/lib/services/cover.service"
import { getErrorMessage } from "@/lib/utils/api"
import { z } from "zod"
import { promises as fs } from "node:fs"
import logger from "@/lib/utils/logger"

const paramsSchema = z.object({
  id: z.coerce.number().int().positive(),
})

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = paramsSchema.parse(await context.params)
    const coverPath = await getTaskCoverPath(params.id)

    const fileBuffer = await fs.readFile(coverPath)

    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=86400",
      },
    })
  } catch (error) {
    logger.error("GET /api/tasks/[id]/cover error:", error)
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}
