import type { SRTEntry } from '../types'

export function parseSRT(srtContent: string): SRTEntry[] {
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

export function srtToFrames(srtContent: string, fps: number): Map<number, SRTEntry[]> {
  const entries = parseSRT(srtContent)
  const frameMap = new Map<number, SRTEntry[]>()

  for (const entry of entries) {
    const startFrame = Math.floor(entry.startTime * fps)
    const endFrame = Math.ceil(entry.endTime * fps)

    for (let frame = startFrame; frame <= endFrame; frame++) {
      const existing = frameMap.get(frame) || []
      existing.push(entry)
      frameMap.set(frame, existing)
    }
  }

  return frameMap
}
