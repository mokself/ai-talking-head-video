import { ZodError } from "zod"

export class ApiError extends Error {
  status: number

  constructor(message: string, status = 400) {
    super(message)
    this.status = status
  }
}

export function getErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    return { status: error.status, message: error.message }
  }

  if (error instanceof ZodError) {
    return {
      status: 400,
      message: error.issues[0]?.message ?? "请求参数不正确",
    }
  }

  if (error instanceof Error) {
    return {
      status: 500,
      message: error.message,
    }
  }

  return {
    status: 500,
    message: "服务器内部错误",
  }
}
