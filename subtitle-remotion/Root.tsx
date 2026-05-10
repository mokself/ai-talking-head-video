import React from 'react'
import { Composition } from 'remotion'
import { SubtitleVideo } from './compositions/SubtitleVideo'
import { DEFAULT_STYLE } from './presets'
import type { SRTEntry } from './types'

const defaultSubtitles: SRTEntry[] = [
  { index: 1, startTime: 0, endTime: 2, text: '示例字幕' },
]

export function RemotionRoot() {
  return (
    <>
      <Composition
        id="SubtitleVideo"
        component={SubtitleVideo as unknown as React.FC<Record<string, unknown>>}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          videoSrc: '',
          subtitles: defaultSubtitles,
          style: DEFAULT_STYLE,
          bgmFadeIn: 0,
          bgmFadeOut: 0,
        }}
      />
    </>
  )
}
