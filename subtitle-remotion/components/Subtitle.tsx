import React from 'react'
import { useCurrentFrame, useVideoConfig, interpolate, spring } from 'remotion'
import type { SubtitleStyle, SRTEntry } from '../types'

interface SubtitleProps {
  entry: SRTEntry
  style: SubtitleStyle
}

export function Subtitle({ entry, style }: SubtitleProps) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  const startFrame = Math.round(entry.startTime * fps)
  const endFrame = Math.round(entry.endTime * fps)

  if (frame < startFrame || frame > endFrame) {
    return null
  }

  const relativeFrame = frame - startFrame
  const duration = endFrame - startFrame

  const positionStyle = getPositionStyle(style.position, style.positionOffsetX, style.positionOffsetY)
  const animationStyle = getAnimationStyle(style.animation, relativeFrame, duration, fps)

  const hasBackground = style.backgroundPadding > 0 && style.backgroundOpacity > 0
  const bgColorWithOpacity = hasBackground ? hexToRgba(style.backgroundColor, style.backgroundOpacity) : 'transparent'
  const strokeCss = style.strokeWidth > 0 ? `${style.strokeWidth}px ${style.strokeColor}` : undefined
  const paddingValue = hasBackground ? `${style.backgroundPadding}px` : '0'

  const textStyle: React.CSSProperties = {
    fontSize: style.fontSize,
    fontFamily: style.fontFamily,
    color: style.color,
    backgroundColor: bgColorWithOpacity,
    WebkitTextStroke: strokeCss,
    paintOrder: 'stroke fill',
    textShadow: style.shadowBlur > 0
      ? `${style.shadowOffsetX}px ${style.shadowOffsetY}px ${style.shadowBlur}px ${style.shadowColor}`
      : undefined,
    padding: paddingValue,
    borderRadius: hasBackground ? `${style.borderRadius}px` : '0',
    textAlign: 'center',
    maxWidth: '90%',
    wordBreak: 'break-word',
    lineHeight: 1.4,
    ...animationStyle,
  }

  return (
    <div style={positionStyle}>
      <div style={textStyle}>{entry.text}</div>
    </div>
  )
}

function getPositionStyle(position: SubtitleStyle['position'], offsetX = 0, offsetY = 0): React.CSSProperties {
  const base: React.CSSProperties = {
    position: 'absolute',
    left: 0,
    right: 0,
    display: 'flex',
    justifyContent: 'center',
    padding: '0 20px',
    transform: `translate(${offsetX}px, ${offsetY}px)`,
  }

  switch (position) {
    case 'top':
      return { ...base, top: '10%' }
    case 'center':
      return { ...base, top: '50%', transform: `translate(${offsetX}px, calc(-50% + ${offsetY}px))` }
    case 'bottom':
    default:
      return { ...base, bottom: '10%' }
  }
}

function getAnimationStyle(
  animation: SubtitleStyle['animation'],
  frame: number,
  duration: number,
  fps: number
): React.CSSProperties {
  switch (animation) {
    case 'fade': {
      const fadeIn = interpolate(frame, [0, Math.min(10, duration)], [0, 1], {
        extrapolateRight: 'clamp',
      })
      const fadeOut = interpolate(
        frame,
        [Math.max(duration - 10, 0), duration],
        [1, 0],
        { extrapolateLeft: 'clamp' }
      )
      const opacity = frame < duration / 2 ? fadeIn : fadeOut
      return { opacity }
    }

    case 'slide': {
      const slideIn = spring({
        frame,
        fps,
        config: { damping: 15, stiffness: 100 },
      })
      return {
        transform: `translateY(${interpolate(slideIn, [0, 1], [50, 0])}px)`,
        opacity: slideIn,
      }
    }

    case 'typewriter': {
      const charsToShow = Math.floor(
        interpolate(frame, [0, Math.min(duration * 0.8, duration)], [0, 1], {
          extrapolateRight: 'clamp',
        }) * 100
      )
      return {
        clipPath: `inset(0 ${100 - charsToShow}% 0 0)`,
      }
    }

    case 'none':
    default:
      return {}
  }
}

function hexToRgba(hex: string, opacity: number): string {
  if (hex === 'transparent' || opacity <= 0) return 'transparent'

  const hexColor = hex.replace('#', '')
  const r = parseInt(hexColor.slice(0, 2), 16)
  const g = parseInt(hexColor.slice(2, 4), 16)
  const b = parseInt(hexColor.slice(4, 6), 16)

  return `rgba(${r},${g},${b},${opacity / 100})`
}
