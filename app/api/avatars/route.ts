import { NextResponse } from "next/server"

import { createAvatar, listAvatars } from "@/lib/repositories/avatar.repo"
import { avatarPayloadSchema } from "@/lib/validations/avatar.schema"
import { getErrorMessage } from "@/lib/utils/api"

export async function GET() {
  try {
    const data = await listAvatars()
    return NextResponse.json({ data })
  } catch (error) {
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}

export async function POST(request: Request) {
  try {
    const json = await request.json()
    const input = avatarPayloadSchema.parse(json)
    const data = await createAvatar(input)

    return NextResponse.json({ data, message: "数字人创建成功" }, { status: 201 })
  } catch (error) {
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}
