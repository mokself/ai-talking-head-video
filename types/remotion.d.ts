declare module 'remotion' {
  import type { ReactNode, CSSProperties } from 'react'

  export function useCurrentFrame(): number
  export function useVideoConfig(): {
    fps: number
    width: number
    height: number
    durationInFrames: number
  }

  export function interpolate(
    input: number,
    inputRange: number[],
    outputRange: number[],
    options?: {
      extrapolateLeft?: 'clamp' | 'extend'
      extrapolateRight?: 'clamp' | 'extend'
    }
  ): number

  export function spring(options: {
    frame: number
    fps: number
    config?: {
      damping?: number
      stiffness?: number
      mass?: number
    }
  }): number

  export function interpolateColors(
    input: number,
    inputRange: number[],
    outputRange: string[]
  ): string

  export const AbsoluteFill: React.FC<{
    children?: ReactNode
    style?: CSSProperties
    className?: string
  }>

  export const Video: React.FC<{
    src: string
    style?: CSSProperties
    startFrom?: number
    endAt?: number
    volume?: number
    playbackRate?: number
  }>

  export const Sequence: React.FC<{
    from: number
    durationInFrames?: number
    children: ReactNode
    name?: string
  }>

  export const Img: React.FC<{
    src: string
    style?: CSSProperties
  }>

  export const Audio: React.FC<{
    src: string
    volume?: number
    startFrom?: number
    endAt?: number
  }>

  export interface CompositionProps {
    id: string
    component: React.FC<Record<string, unknown>>
    durationInFrames: number
    fps: number
    width: number
    height: number
    defaultProps?: Record<string, unknown>
    calculateMetadata?: (props: { props: Record<string, unknown> }) => {
      durationInFrames?: number
      fps?: number
      width?: number
      height?: number
      props?: Record<string, unknown>
    }
  }

  export const Composition: React.FC<CompositionProps>
  export const Still: React.FC<CompositionProps>
}

declare module '@remotion/player' {
  import type { CSSProperties } from 'react'

  export interface PlayerProps {
    component: React.FC<Record<string, unknown>>
    inputProps: Record<string, unknown>
    durationInFrames: number
    fps: number
    compositionWidth: number
    compositionHeight: number
    style?: CSSProperties
    controls?: boolean
    autoPlay?: boolean
    loop?: boolean
    numberOfSharedAudioTags?: number
    clickToPlay?: boolean
    doubleClickToFullscreen?: boolean
    spaceKeyToPlayOrPause?: boolean
    playbackRate?: number
    allowFullscreen?: boolean
    moveToBeginningWhenEnded?: boolean
    showVolumeControls?: boolean
    poster?: string
    renderLoading?: () => React.ReactNode
    onError?: (error: Error) => void
  }

  export const Player: React.FC<PlayerProps>
}

declare module '@remotion/renderer' {
  export function renderMedia(options: {
    composition: {
      id: string
      width: number
      height: number
      fps: number
      durationInFrames: number
      defaultProps?: Record<string, unknown>
      props?: Record<string, unknown>
    }
    serveUrl: string
    codec: 'h264' | 'h265' | 'vp8' | 'vp9'
    outputLocation: string
    inputProps?: Record<string, unknown>
  }): Promise<void>

  export function bundle(entryPoint: string): Promise<string>
}
