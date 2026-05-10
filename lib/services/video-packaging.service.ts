import "server-only"

import path from "node:path"
import { pathToFileURL } from "node:url"
import { mkdir } from "node:fs/promises"
import { bundle } from "@remotion/bundler"
import { renderMedia } from "@remotion/renderer"
import type { SubtitleStyle, SRTEntry } from "@/subtitle-remotion/types"

interface BgmOptions {
  path: string
  volume: number
  fadeIn: number
  fadeOut: number
}

interface RenderOptions {
  videoPath: string
  srtContent: string
  style: SubtitleStyle
  outputPath: string
  bgm?: BgmOptions
}

let cachedServeUrl: string | null = null

async function getServeUrl(): Promise<string> {
  if (cachedServeUrl) return cachedServeUrl

  const outDir = path.resolve(process.cwd(), "public/remotion-bundle")
  await mkdir(outDir, { recursive: true })

  const entryPoint = path.resolve(process.cwd(), "subtitle-remotion/index.server.tsx")
  await bundle({
    entryPoint,
    outDir,
    onProgress: () => {},
  })

  const port = process.env.PORT || 3000
  cachedServeUrl = `http://localhost:${port}/remotion-bundle`
  return cachedServeUrl
}

export async function renderVideoWithSubtitles(options: RenderOptions): Promise<void> {
  const { videoPath, srtContent, style, outputPath, bgm } = options

  const outputDir = path.dirname(outputPath)
  await mkdir(outputDir, { recursive: true })

  const serveUrl = await getServeUrl()

  const subtitles: SRTEntry[] = parseSRTSimple(srtContent)

  const lastEntry = subtitles[subtitles.length - 1]
  const durationInFrames = lastEntry ? Math.ceil(lastEntry.endTime) * 30 + 30 : 300

  const inputProps = {
    videoSrc: pathToFileURL(videoPath).href,
    subtitles,
    style,
    bgmSrc: bgm ? pathToFileURL(bgm.path).href : undefined,
    bgmVolume: bgm?.volume ?? 50,
    bgmFadeIn: bgm?.fadeIn ?? 0,
    bgmFadeOut: bgm?.fadeOut ?? 0,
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
    outputLocation: outputPath,
    inputProps,
  })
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
