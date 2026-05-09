import "server-only"

import { spawn } from "node:child_process"
import { unlink, writeFile } from "node:fs/promises"
import path from "node:path"
import { ffmpegPath } from "../utils/media"

export async function addSubtitleToVideo(srtContent: string, videoPath: string) {
  // TODO
}

function hexToBGRA(hex: string) {
  const hexColor = hex.replace("#", "")
  const alpha = hexColor.length === 8 ? hexColor.slice(6, 8) : '00'
  const rgb = hexColor.slice(0, 6).padEnd(6, "0")
  const bgr = rgb.slice(4, 6) + rgb.slice(2, 4) + rgb.slice(0, 2)
  return `&H${alpha}${bgr}&`
}