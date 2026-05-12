"use client"

import { useState } from "react"
import { KeyRoundIcon, Loader2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { TOKEN_STORAGE_KEY } from "@/lib/utils/auth-headers"

interface AuthDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export function AuthDialog({ open, onOpenChange, onSuccess }: AuthDialogProps) {
  const [secretKey, setSecretKey] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secretKey }),
      })

      const payload = await response.json().catch(() => null)

      if (!response.ok || !payload?.data?.token) {
        setError(payload?.message ?? "认证失败")
        return
      }

      localStorage.setItem(TOKEN_STORAGE_KEY, payload.data.token)
      setSecretKey("")
      onOpenChange(false)
      onSuccess?.()
    } catch {
      setError("网络请求失败")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false}>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRoundIcon className="size-5" />
              接口密钥验证
            </DialogTitle>
            <DialogDescription>
              系统已开启接口加密，请输入密钥以继续访问。
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input
              type="password"
              placeholder="请输入密钥"
              value={secretKey}
              onChange={(e) => {
                setSecretKey(e.target.value)
                setError("")
              }}
              autoFocus
              disabled={loading}
              autoComplete="current-password"
            />
            {error && (
              <p className="mt-2 text-sm text-destructive">{error}</p>
            )}
          </div>
          <DialogFooter>
            <Button type="submit" disabled={loading || !secretKey.trim()} className="w-full">
              {loading && <Loader2Icon className="mr-2 size-4 animate-spin" />}
              验证
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
