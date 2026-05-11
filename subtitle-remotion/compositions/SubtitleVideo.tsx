import React, { useEffect, useState } from 'react'
// @ts-expect-error delayRender/continueRender types not resolved under bundler moduleResolution
import { AbsoluteFill, useVideoConfig, useCurrentFrame, interpolate, delayRender, continueRender } from 'remotion'
import { Video, Audio } from '@remotion/media'
import { Subtitle } from '../components/Subtitle'
import type { SubtitleStyle, SRTEntry } from '../types'

interface FontInfo {
  fontFamily: string
  fontUrl: string
}

interface SubtitleVideoProps {
  videoSrc: string
  subtitles: SRTEntry[]
  style: SubtitleStyle
  bgmSrc?: string
  bgmVolume?: number
  bgmFadeIn?: number
  bgmFadeOut?: number
  customFont?: FontInfo
}

export function SubtitleVideo({
  videoSrc,
  subtitles,
  style,
  bgmSrc,
  bgmVolume = 50,
  bgmFadeIn = 0,
  bgmFadeOut = 0,
  customFont,
}: SubtitleVideoProps) {
  const { width, height, durationInFrames, fps } = useVideoConfig()
  const frame = useCurrentFrame()

  const [fontLoaded, setFontLoaded] = useState(!customFont)
  const [handle] = useState(() => customFont ? delayRender('Loading font') : null)

  useEffect(() => {
    if (!customFont || !handle) return

    const fontFace = new FontFace(customFont.fontFamily, `url(${customFont.fontUrl})`)
    fontFace.load()
      .then((loadedFont) => {
        document.fonts.add(loadedFont)
        setFontLoaded(true)
        continueRender(handle)
      })
      .catch((err) => {
        console.error('Failed to load font:', err)
        setFontLoaded(true)
        continueRender(handle)
      })
  }, [customFont, handle])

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
        durationInFrames={durationInFrames}
        from={0}
        name="Video"
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
        }}
      />
      {bgmSrc && (
        <Audio src={bgmSrc} volume={volume} durationInFrames={durationInFrames} from={0} name="BGM" showInTimeline={false} />
      )}
      {subtitles.map((entry) => (
        <Subtitle key={entry.index} entry={entry} style={style} />
      ))}
    </AbsoluteFill>
  )
}
