import React from 'react'
import { AbsoluteFill, Video, Audio, useVideoConfig, useCurrentFrame, interpolate } from 'remotion'
import { Subtitle } from '../components/Subtitle'
import type { SubtitleStyle, SRTEntry } from '../types'

interface SubtitleVideoProps {
  videoSrc: string
  subtitles: SRTEntry[]
  style: SubtitleStyle
  bgmSrc?: string
  bgmVolume?: number
  bgmFadeIn?: number
  bgmFadeOut?: number
}

export function SubtitleVideo({
  videoSrc,
  subtitles,
  style,
  bgmSrc,
  bgmVolume = 50,
  bgmFadeIn = 0,
  bgmFadeOut = 0,
}: SubtitleVideoProps) {
  const { width, height, durationInFrames, fps } = useVideoConfig()
  const frame = useCurrentFrame()

  const baseVolume = bgmVolume / 100
  let volume = baseVolume

  if (bgmFadeIn > 0) {
    const fadeInFrames = bgmFadeIn * fps
    volume = interpolate(frame, [0, fadeInFrames], [0, baseVolume], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
  }

  if (bgmFadeOut > 0) {
    const fadeOutFrames = bgmFadeOut * fps
    const fadeOutStart = durationInFrames - fadeOutFrames
    const fadeOutVolume = interpolate(frame, [fadeOutStart, durationInFrames], [baseVolume, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
    volume = Math.min(volume, fadeOutVolume)
  }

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
        <Audio src={bgmSrc} volume={volume} />
      )}
      {subtitles.map((entry) => (
        <Subtitle key={entry.index} entry={entry} style={style} />
      ))}
    </AbsoluteFill>
  )
}
