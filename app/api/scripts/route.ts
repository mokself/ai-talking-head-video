import { NextResponse } from "next/server"

import { createScript, listScripts } from "@/lib/repositories/script.repo"
import { scriptPayloadSchema } from "@/lib/validations/script.schema"
import { getErrorMessage } from "@/lib/utils/api"

export async function GET() {
  try {
    const data = await listScripts()
    return NextResponse.json({ data })
  } catch (error) {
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
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}
