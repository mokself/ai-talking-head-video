import "server-only"

import path from "node:path"
import { pathToFileURL } from "node:url"
import { bundle } from "@remotion/bundler"
import { renderMedia } from "@remotion/renderer"
import type { SubtitleStyle, SRTEntry } from "@/subtitle-remotion/types"
import { getSignedUrl, downloadToTemp, uploadToCos } from "@/lib/utils/cos"
import fs from "node:fs/promises"

interface BgmOptions {
  cosKey: string
  volume: number
  fadeIn: number
  fadeOut: number
}

interface FontInfo {
  fontFamily: string
  fontUrl: string
}

interface RenderOptions {
  videoCosKey: string
  srtContent: string
  style: SubtitleStyle
  outputCosKey: string
  bgm?: BgmOptions
  customFont?: FontInfo
}

let cachedBundlePath: string | null = null

async function getBundlePath(): Promise<string> {
  if (cachedBundlePath) return cachedBundlePath

  const entryPoint = path.resolve(process.cwd(), "subtitle-remotion/index.server.tsx")
  cachedBundlePath = await bundle({
    entryPoint,
    onProgress: () => {},
  })

  return cachedBundlePath
}

export async function renderVideoWithSubtitles(options: RenderOptions): Promise<void> {
  const { videoCosKey, srtContent, style, outputCosKey, bgm } = options

  // 从 COS 下载视频到临时文件
  const videoSignedUrl = await getSignedUrl(videoCosKey)
  const videoExt = path.extname(videoCosKey)
  const localVideoPath = await downloadToTemp(videoSignedUrl, videoExt)

  // 从 COS 下载 BGM 到临时文件（如果有）
  let localBgmPath: string | undefined
  if (bgm) {
    const bgmSignedUrl = await getSignedUrl(bgm.cosKey)
    const bgmExt = path.extname(bgm.cosKey)
    localBgmPath = await downloadToTemp(bgmSignedUrl, bgmExt)
  }

  const serveUrl = await getBundlePath()

  const subtitles: SRTEntry[] = parseSRTSimple(srtContent)

  const lastEntry = subtitles[subtitles.length - 1]
  const durationInFrames = lastEntry ? Math.ceil(lastEntry.endTime) * 30 + 30 : 300

  // 输出到临时文件
  const tempOutputPath = path.join(
    (await import("node:os")).tmpdir(),
    "ai-video-cos",
    `${(await import("node:crypto")).randomUUID()}.mp4`
  )
  await fs.mkdir(path.dirname(tempOutputPath), { recursive: true })

  const inputProps = {
    videoSrc: pathToFileURL(localVideoPath).href,
    subtitles,
    style,
    bgmSrc: localBgmPath ? pathToFileURL(localBgmPath).href : undefined,
    bgmVolume: bgm?.volume ?? 50,
    bgmFadeIn: bgm?.fadeIn ?? 0,
    bgmFadeOut: bgm?.fadeOut ?? 0,
    customFont: options.customFont,
  }

  await renderMedia({
    composition: {
      id: "SubtitleVideo",
      durationInFrames,
      fps: 30,
      width: 1080,
      height: 1920,
      defaultProps: {},
    },
    serveUrl,
    codec: "h264",
    outputLocation: tempOutputPath,
    inputProps,
  })

  // 上传渲染结果到 COS
  const outputBuffer = await fs.readFile(tempOutputPath)
  await uploadToCos(outputCosKey, outputBuffer)
}

function parseSRTSimple(srtContent: string): SRTEntry[] {
  const entries: SRTEntry[] = []
  const blocks = srtContent.trim().split(/\n\n+/)

  for (const block of blocks) {
    const lines = block.trim().split('\n')
    if (lines.length < 3) continue

    const index = parseInt(lines[0], 10)
    const timeMatch = lines[1].match(
      /(\d{2}):(\d{2}):(\d{2}),(\d{3})\s*-->\s*(\d{2}):(\d{2}):(\d{2}),(\d{3})/
    )

    if (!timeMatch) continue

    const startTime =
      parseInt(timeMatch[1]) * 3600 +
      parseInt(timeMatch[2]) * 60 +
      parseInt(timeMatch[3]) +
      parseInt(timeMatch[4]) / 1000

    const endTime =
      parseInt(timeMatch[5]) * 3600 +
      parseInt(timeMatch[6]) * 60 +
      parseInt(timeMatch[7]) +
      parseInt(timeMatch[8]) / 1000

    const text = lines.slice(2).join(' ').trim()

    entries.push({ index, startTime, endTime, text })
  }

  return entries
}
