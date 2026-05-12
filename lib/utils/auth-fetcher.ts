import { getAuthHeaders, dispatchUnauthorized } from "@/lib/utils/auth-headers"

export async function authFetcher<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: getAuthHeaders(),
  })

  if (response.status === 401) {
    dispatchUnauthorized()
    throw new Error("认证失败，请输入密钥")
  }

  const payload = (await response.json().catch(() => null)) as
    | T
    | { message?: string }
    | null

  if (!response.ok || !payload) {
    throw new Error(
      payload && typeof payload === "object" && "message" in payload
        ? ((payload as { message?: string }).message ?? "请求失败")
        : "请求失败"
    )
  }

  return payload as T
}
