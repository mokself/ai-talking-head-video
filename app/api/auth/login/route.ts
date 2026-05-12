import { NextResponse } from "next/server"
import { generateToken } from "@/lib/utils/token"
import { getErrorMessage } from "@/lib/utils/api"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { secretKey } = body

    if (!secretKey || typeof secretKey !== "string") {
      return NextResponse.json({ message: "请输入密钥" }, { status: 400 })
    }

    const expectedKey = process.env.API_SECRET_KEY
    if (!expectedKey) {
      return NextResponse.json({ message: "服务端未配置密钥" }, { status: 500 })
    }

    if (secretKey !== expectedKey) {
      return NextResponse.json({ message: "密钥不正确" }, { status: 401 })
    }

    const token = await generateToken()
    return NextResponse.json({ data: { token } })
  } catch (error) {
    const { status, message } = getErrorMessage(error)
    return NextResponse.json({ message }, { status })
  }
}
