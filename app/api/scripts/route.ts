import { NextResponse } from "next/server"

import { createScript, listScripts } from "@/lib/repositories/script.repo"
import { ApiError, getErrorMessage } from "@/lib/utils/api"
import { scriptPayloadSchema } from "@/lib/validations/script.schema"
import logger from "@/lib/utils/logger"

const DEFAULT_PAGE = 1
const DEFAULT_PAGE_SIZE = 10
const MAX_PAGE_SIZE = 50

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const page = getPositiveInteger(searchParams.get("page"), DEFAULT_PAGE)
    const pageSize = getPageSize(searchParams.get("pageSize"))
    const used = getBoolean(searchParams.get("used"))
    const { data, total } = await listScripts({ used, page, pageSize })
    const totalPages = Math.max(1, Math.ceil(total / pageSize))

    return NextResponse.json({
      data,
      pagination: {
        page,
        pageSize,
        total,
        totalPages,
      },
    })
  } catch (error) {
    logger.error("GET /api/scripts error:", error)
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}

export async function POST(request: Request) {
  try {
    const json = await request.json()
    const input = scriptPayloadSchema.parse(json)
    const data = await createScript(input.content)

    return NextResponse.json({ data, message: "文案创建成功" }, { status: 201 })
  } catch (error) {
    logger.error("POST /api/scripts error:", error)
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}

function getPositiveInteger(value: string | null, fallback: number) {
  if (!value) {
    return fallback
  }

  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new ApiError("分页参数不正确")
  }

  return parsed
}

function getBoolean(value: string | null) {
  if (value === null) {
    return null
  }

  return value === "true" ? true : false
}

function getPageSize(value: string | null) {
  const pageSize = getPositiveInteger(value, DEFAULT_PAGE_SIZE)

  if (pageSize > MAX_PAGE_SIZE) {
    throw new ApiError(`每页数量不能超过 ${MAX_PAGE_SIZE}`)
  }

  return pageSize
}
