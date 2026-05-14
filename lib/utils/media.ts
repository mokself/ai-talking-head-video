import { ApiError } from "@/lib/utils/api"
import { getSignedUrl } from "@/lib/utils/cos"

export async function createCOSMediaResponse(cosKey: string) {
  if (!cosKey) {
    throw new ApiError("文件不存在", 404)
  }

  const signedUrl = await getSignedUrl(cosKey)

  return Response.redirect(signedUrl, 302)
}

export function ffmpegPath(filePath: string) {
  return filePath.replace(/\\/g, "/").replace(/^([A-Z]):/, '$1\\\\:')
}
