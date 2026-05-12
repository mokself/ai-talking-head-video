import { getAuthHeaders, dispatchUnauthorized } from "@/lib/utils/auth-headers"

export async function requestJson<T>(input: RequestInfo | URL, init?: RequestInit) {
  const response = await fetch(input, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
      ...(init?.headers ?? {}),
    },
  })

  if (response.status === 401) {
    dispatchUnauthorized()
    throw new Error("认证失败，请输入密钥")
  }

  const payload = (await response.json().catch(() => null)) as
    | { data?: T; message?: string }
    | null

  if (!response.ok) {
    throw new Error(payload?.message ?? "请求失败")
  }

  return payload?.data as T
}
