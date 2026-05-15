"use client"

import useSWR from "swr"
import { authFetcher } from "@/lib/utils/auth-fetcher"
import { COS_SIGNED_URL_EXPIRES } from "@/lib/utils/consts"

// 在过期前 5 分钟刷新，留出安全余量
const REFRESH_INTERVAL = (COS_SIGNED_URL_EXPIRES - 300) * 1000

export function useSignedUrl(cosKey: string | null | undefined) {
  const { data, error, isLoading } = useSWR(
    cosKey ? `/api/media/signed-url?key=${encodeURIComponent(cosKey)}` : null,
    authFetcher<{ url: string }>,
    {
      // 刷新间隔，单位为毫秒
      refreshInterval: REFRESH_INTERVAL,
      // 窗口聚焦时不重新验证（避免不必要的请求）
      revalidateOnFocus: false,
      // 网络恢复时不重新验证
      revalidateOnReconnect: false,
      // 保持之前的数据，避免加载白屏
      keepPreviousData: true,
      // 去重间隔，短时间内重复请求只会触发一次请求
      dedupingInterval: REFRESH_INTERVAL,
      // 不在挂载时立即重新验证（如果缓存还有效）
      revalidateOnMount: true,
    }
  )

  return {
    url: data?.url ?? null,
    isLoading,
    error,
  }
}
