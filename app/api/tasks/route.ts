import { NextResponse } from "next/server"

import { createTask } from "@/lib/services/task-create.service"
import { getTaskList } from "@/lib/services/task-query.service"
import { ApiError, getErrorMessage } from "@/lib/utils/api"
import logger from "@/lib/utils/logger"

const DEFAULT_PAGE = 1
const DEFAULT_PAGE_SIZE = 10
const MAX_PAGE_SIZE = 50

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const page = getPositiveInteger(searchParams.get("page"), DEFAULT_PAGE)
    const pageSize = getPageSize(searchParams.get("pageSize"))
    const { data, total } = await getTaskList(page, pageSize)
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
    logger.error("GET /api/tasks error:", error)
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}

export async function POST(request: Request) {
  try {
    const json = await request.json()
    const data = await createTask(json)

    return NextResponse.json({ data, message: "任务创建成功" }, { status: 201 })
  } catch (error) {
    logger.error("POST /api/tasks error:", error)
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

function getPageSize(value: string | null) {
  const pageSize = getPositiveInteger(value, DEFAULT_PAGE_SIZE)

  if (pageSize > MAX_PAGE_SIZE) {
    throw new ApiError(`每页数量不能超过 ${MAX_PAGE_SIZE}`)
  }

  return pageSize
}
