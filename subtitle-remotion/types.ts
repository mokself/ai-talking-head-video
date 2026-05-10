export interface SubtitleStyle {
  fontSize: number
  fontFamily: string
  color: string
  backgroundColor: string
  backgroundOpacity: number
  backgroundPadding: number
  borderRadius: number
  strokeColor: string
  strokeWidth: number
  shadowColor: string
  shadowBlur: number
  shadowOffsetX: number
  shadowOffsetY: number
  position: 'top' | 'center' | 'bottom'
  positionOffsetX: number
  positionOffsetY: number
  animation: 'none' | 'fade' | 'slide' | 'typewriter'
}

export interface SubtitlePreset {
  id: string
  name: string
  preview: string
  style: SubtitleStyle
}

export interface SRTEntry {
  index: number
  startTime: number
  endTime: number
  text: string
}

export interface BgmConfig {
  id: number
  volume: number
  fadeIn: number
  fadeOut: number
}
