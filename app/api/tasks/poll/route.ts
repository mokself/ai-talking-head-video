import { NextResponse } from "next/server"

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
