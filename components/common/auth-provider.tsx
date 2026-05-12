"use client"

import { createContext, useCallback, useContext, useEffect, useState } from "react"
import { AuthDialog } from "./auth-dialog"
import { TOKEN_STORAGE_KEY } from "@/lib/utils/auth-headers"

interface AuthContextValue {
  showAuthDialog: () => void
  getToken: () => string | null
  clearToken: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider")
  }
  return ctx
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const [pendingCallback, setPendingCallback] = useState<(() => void) | null>(null)

  const showAuthDialog = useCallback(() => {
    setOpen(true)
  }, [])

  const getToken = useCallback(() => {
    if (typeof window === "undefined") return null
    return localStorage.getItem(TOKEN_STORAGE_KEY)
  }, [])

  const clearToken = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
  }, [])

  const handleSuccess = useCallback(() => {
    pendingCallback?.()
    setPendingCallback(null)
  }, [pendingCallback])

  // Listen for 401 events from fetch interceptors
  useEffect(() => {
    const handler = () => {
      clearToken()
      showAuthDialog()
    }
    window.addEventListener("auth:unauthorized", handler)
    return () => window.removeEventListener("auth:unauthorized", handler)
  }, [clearToken, showAuthDialog])

  return (
    <AuthContext.Provider value={{ showAuthDialog, getToken, clearToken }}>
      {children}
      <AuthDialog open={open} onOpenChange={setOpen} onSuccess={handleSuccess} />
    </AuthContext.Provider>
  )
}
