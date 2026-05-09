import "server-only"

import { spawn } from "node:child_process"
import { unlink, writeFile, mkdir } from "node:fs/promises"
import path from "node:path"
import { ffmpegPath } from "../utils/media"
import type { SubtitleStyle } from "@/subtitle-remotion/types"
import { parseSRT } from "@/subtitle-remotion/utils/srt-parser"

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

export async function renderVideoWithSubtitles(options: RenderOptions): Promise<void> {
  const { videoPath, srtContent, style, outputPath, bgm } = options

  const outputDir = path.dirname(outputPath)
  await mkdir(outputDir, { recursive: true })

  const srtPath = outputPath.replace('.mp4', '.srt')
  await writeFile(srtPath, srtContent, 'utf-8')

  return new Promise((resolve, reject) => {
    const assContent = generateASS(srtContent, style)
    const assPath = outputPath.replace('.mp4', '.ass')
    writeFile(assPath, assContent, 'utf-8')
      .then(() => {
        const ffmpegArgs: string[] = [
          '-i', videoPath,
        ]

        if (bgm) {
          ffmpegArgs.push('-i', bgm.path)
        }

        ffmpegArgs.push('-vf', `ass=${ffmpegPath(assPath)}`)

        if (bgm) {
          const volume = bgm.volume / 100
          const bgmFilters: string[] = []

          bgmFilters.push(`volume=${volume}`)

          if (bgm.fadeIn > 0) {
            bgmFilters.push(`afade=t=in:st=0:d=${bgm.fadeIn}`)
          }

          if (bgm.fadeOut > 0) {
            bgmFilters.push(`afade=t=out:st=0:d=${bgm.fadeOut}`)
          }

          const bgmFilterChain = bgmFilters.join(',')

          ffmpegArgs.push(
            '-filter_complex',
            `[0:a]acopy[orig];[1:a]${bgmFilterChain}[bgm];[orig][bgm]amix=inputs=2:duration=first:dropout_transition=2[aout]`,
            '-map', '0:v',
            '-map', '[aout]',
            '-c:v', 'libx264',
            '-preset', 'medium',
            '-crf', '23',
            '-c:a', 'aac',
            '-y',
            outputPath,
          )
        } else {
          ffmpegArgs.push(
            '-c:a', 'copy',
            '-y',
            outputPath,
          )
        }

        const ffmpeg = spawn('ffmpeg', ffmpegArgs)

        let stderr = ''
        ffmpeg.stderr.on('data', (data) => {
          stderr += data.toString()
        })

        ffmpeg.on('close', async (code) => {
          try {
            await unlink(srtPath).catch(() => {})
            await unlink(assPath).catch(() => {})
          } catch {}

          if (code === 0) {
            resolve()
          } else {
            reject(new Error(`FFmpeg failed with code ${code}: ${stderr}`))
          }
        })

        ffmpeg.on('error', async (err) => {
          try {
            await unlink(srtPath).catch(() => {})
            await unlink(assPath).catch(() => {})
          } catch {}
          reject(err)
        })
      })
      .catch(reject)
  })
}

function generateASS(srtContent: string, style: SubtitleStyle): string {
  const entries = parseSRT(srtContent)

  const positionMap = {
    top: '\\pos(540,200)',
    center: '\\pos(540,960)',
    bottom: '\\pos(540,1720)',
  }

  const animationMap: Record<string, string> = {
    none: '',
    fade: '\\fad(300,300)',
    slide: '\\move(540,1770,540,1720)\\fad(200,0)',
    typewriter: '',
  }

  const primaryColor = hexToASSColor(style.color)
  const outlineColor = hexToASSColor(style.strokeColor)
  const shadowColor = hexToASSColor(style.shadowColor)

  let ass = `[Script Info]
Title: Subtitles
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial,${style.fontSize},${primaryColor},&H000000FF,${outlineColor},${shadowColor},0,0,0,0,100,100,0,0,1,${style.strokeWidth},${style.shadowBlur > 0 ? 2 : 0},2,20,20,20,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`

  for (const entry of entries) {
    const startTime = formatASSTime(entry.startTime)
    const endTime = formatASSTime(entry.endTime)
    const pos = positionMap[style.position]
    const anim = animationMap[style.animation]

    ass += `Dialogue: 0,${startTime},${endTime},Default,,0,0,0,,{${pos}${anim}}${entry.text}\n`
  }

  return ass
}

function hexToASSColor(hex: string): string {
  if (hex === 'transparent') return '&H00000000'

  const hexColor = hex.replace('#', '')
  const r = hexColor.slice(0, 2)
  const g = hexColor.slice(2, 4)
  const b = hexColor.slice(4, 6)
  const a = hexColor.length === 8 ? hexColor.slice(6, 8) : '00'

  return `&H${a}${b}${g}${r}`
}

function formatASSTime(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  const cs = Math.floor((seconds % 1) * 100)

  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`
}

export async function addSubtitleToVideo(srtContent: string, videoPath: string) {
  const outputPath = videoPath.replace('.mp4', '-subtitled.mp4')
  await renderVideoWithSubtitles({
    videoPath,
    srtContent,
    style: {
      fontSize: 36,
      fontFamily: 'sans-serif',
      color: '#ffffff',
      backgroundColor: 'transparent',
      strokeColor: '#000000',
      strokeWidth: 2,
      shadowColor: 'rgba(0,0,0,0.5)',
      shadowBlur: 4,
      shadowOffsetX: 0,
      shadowOffsetY: 2,
      position: 'bottom',
      animation: 'fade',
    },
    outputPath,
  })
  return outputPath
}