import { NextResponse } from "next/server"
import { z } from "zod"
import path from "node:path"
import { randomUUID } from "node:crypto"

import { getRunninghubTaskById } from "@/lib/repositories/runninghub.repo"
import { getBgmById } from "@/lib/repositories/bgm.repo"
import { renderVideoWithSubtitles } from "@/lib/services/video-packaging.service"
import { ApiError, getErrorMessage } from "@/lib/utils/api"
import logger from "@/lib/utils/logger"

const subtitleStyleSchema = z.object({
  fontSize: z.number().min(12).max(72),
  fontFamily: z.string(),
  color: z.string(),
  backgroundColor: z.string(),
  strokeColor: z.string(),
  strokeWidth: z.number().min(0).max(10),
  shadowColor: z.string(),
  shadowBlur: z.number().min(0).max(30),
  shadowOffsetX: z.number(),
  shadowOffsetY: z.number(),
  position: z.enum(['top', 'center', 'bottom']),
  positionOffsetX: z.number().min(-500).max(500).default(0),
  positionOffsetY: z.number().min(-500).max(500).default(0),
  backgroundOpacity: z.number().min(0).max(100).default(0),
  backgroundPadding: z.number().min(0).max(50).default(0),
  borderRadius: z.number().min(0).max(50).default(4),
  animation: z.enum(['none', 'fade', 'slide', 'typewriter']),
})

const bgmSchema = z.object({
  id: z.number().int().positive(),
  volume: z.number().min(0).max(100).default(50),
  fadeIn: z.number().min(0).max(10).default(0),
  fadeOut: z.number().min(0).max(10).default(0),
}).optional()

const customFontSchema = z.object({
  fontFamily: z.string(),
  fontUrl: z.string(),
}).optional()

const requestBodySchema = z.object({
  style: subtitleStyleSchema,
  srtContent: z.string(),
  bgm: bgmSchema,
  customFont: customFontSchema,
})

const paramsSchema = z.object({
  id: z.coerce.number().int().positive(),
})

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = paramsSchema.parse(await context.params)
    const body = requestBodySchema.parse(await request.json())

    const rhTask = await getRunninghubTaskById(params.id)

    if (!rhTask) {
      throw new ApiError("任务不存在", 404)
    }

    if (rhTask.status !== "SUCCESS" || !rhTask.outputPath) {
      throw new ApiError("任务尚未完成", 400)
    }

    const outputFileName = `video-${params.id}-${randomUUID()}.mp4`
    const outputPath = path.join(process.env.PACKAGING_OUTPUT_PATH || process.cwd(), outputFileName)

    let bgmOptions = undefined
    if (body.bgm) {
      const bgm = await getBgmById(body.bgm.id)
      if (!bgm) {
        throw new ApiError("BGM 不存在", 404)
      }
      bgmOptions = {
        path: bgm.filePath,
        volume: body.bgm.volume,
        fadeIn: body.bgm.fadeIn,
        fadeOut: body.bgm.fadeOut,
      }
    }

    await renderVideoWithSubtitles({
      videoPath: rhTask.outputPath,
      srtContent: body.srtContent,
      style: body.style,
      outputPath,
      bgm: bgmOptions,
      customFont: body.customFont,
    })

    return NextResponse.json({
      data: { outputPath: `/api/tasks/${params.id}/packaging/download/${outputFileName}` },
      message: "渲染成功",
    })
  } catch (error) {
    logger.error("POST /api/tasks/[id]/packaging/render error:", error)
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}
