const TOKEN_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000 // 7 days

async function hmacSha256(key: string, data: string): Promise<string> {
  const encoder = new TextEncoder()
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  )
  const signature = await crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(data))
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
}

function generateRandomHex(bytes: number): string {
  const array = new Uint8Array(bytes)
  crypto.getRandomValues(array)
  return Array.from(array)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
}

export async function generateToken(): Promise<string> {
  const secretKey = process.env.API_SECRET_KEY
  if (!secretKey) {
    throw new Error("API_SECRET_KEY is not configured")
  }

  const randomToken = generateRandomHex(32)
  const timestamp = Date.now().toString()
  const signature = await hmacSha256(secretKey, randomToken + timestamp)

  return `${randomToken}.${timestamp}.${signature}`
}

export async function verifyToken(token: string): Promise<boolean> {
  const secretKey = process.env.API_SECRET_KEY
  if (!secretKey) {
    return false
  }

  const parts = token.split(".")
  if (parts.length !== 3) {
    return false
  }

  const [randomToken, timestamp, signature] = parts

  const expectedSignature = await hmacSha256(secretKey, randomToken + timestamp)
  if (signature !== expectedSignature) {
    return false
  }

  const tokenTime = parseInt(timestamp, 10)
  if (isNaN(tokenTime) || Date.now() - tokenTime > TOKEN_EXPIRY_MS) {
    return false
  }

  return true
}
