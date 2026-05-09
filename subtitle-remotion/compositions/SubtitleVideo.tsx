import React from 'react'
import { AbsoluteFill, Video, Audio, useVideoConfig } from 'remotion'
import { Subtitle } from '../components/Subtitle'
import type { SubtitleStyle, SRTEntry, BgmConfig } from '../types'

interface SubtitleVideoProps {
  videoSrc: string
  subtitles: SRTEntry[]
  style: SubtitleStyle
  bgmSrc?: string
  bgmVolume?: number
}

export function SubtitleVideo({ videoSrc, subtitles, style, bgmSrc, bgmVolume = 50 }: SubtitleVideoProps) {
  const { width, height } = useVideoConfig()

  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      <Video
        src={videoSrc}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
        }}
      />
      {bgmSrc && (
        <Audio src={bgmSrc} volume={bgmVolume / 100} />
      )}
      {subtitles.map((entry) => (
        <Subtitle key={entry.index} entry={entry} style={style} />
      ))}
    </AbsoluteFill>
  )
}
