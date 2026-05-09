import { NextResponse } from "next/server"

import { listBgm, createBgm } from "@/lib/repositories/bgm.repo"
import { saveBgmFile } from "@/lib/utils/bgm-upload"
import { ApiError, getErrorMessage } from "@/lib/utils/api"
import logger from "@/lib/utils/logger"

export async function GET() {
  try {
    const bgmList = await listBgm()
    return NextResponse.json({ data: bgmList, message: "success" })
  } catch (error) {
    logger.error("GET /api/bgm error:", error)
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData()
    const file = formData.get("file") as File | null

    if (!file) {
      throw new ApiError("请选择要上传的 BGM 文件", 400)
    }

    const { filePath, originalName, fileSize } = await saveBgmFile(file)

    const name = (formData.get("name") as string) || originalName.replace(/\.[^/.]+$/, "")

    const bgm = await createBgm({
      name,
      filePath,
      fileSize,
    })

    return NextResponse.json({ data: bgm, message: "上传成功" })
  } catch (error) {
    logger.error("POST /api/bgm error:", error)
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}
