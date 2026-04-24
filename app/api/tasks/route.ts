import { NextResponse } from "next/server"

import { createTasks } from "@/lib/services/task-create.service"
import { getTaskList } from "@/lib/services/task-query.service"
import { getErrorMessage } from "@/lib/utils/api"

export async function GET() {
  try {
    const data = await getTaskList()
    return NextResponse.json({ data })
  } catch (error) {
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}

export async function POST(request: Request) {
  try {
    const json = await request.json()
    const data = await createTasks(json)

    return NextResponse.json({ data, message: "任务创建成功" }, { status: 201 })
  } catch (error) {
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}
