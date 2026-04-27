import { writeFile } from "node:fs/promises"

export async function downloadFile(url: string, savePath: string) {
  const response = await fetch(url)
  if (!response.ok) {
    throw new ApiError(`下载文件失败，状态码：${response.status}`)
  }

  const buffer = Buffer.from(await response.arrayBuffer())
  await writeFile(savePath, buffer)
}