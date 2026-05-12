const TOKEN_STORAGE_KEY = "api_auth_token"

export function getAuthHeaders(): Record<string, string> {
  if (typeof window === "undefined") return {}
  const token = localStorage.getItem(TOKEN_STORAGE_KEY)
  if (!token) return {}
  return { Authorization: `Bearer ${token}` }
}

export function dispatchUnauthorized() {
  window.dispatchEvent(new CustomEvent("auth:unauthorized"))
}

export { TOKEN_STORAGE_KEY }
