"use client"

import { useEffect, useState, useRef } from 'react'
import { Player } from '@remotion/player'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DownloadIcon, Loader2Icon, ArrowLeftIcon, UploadIcon, PlayIcon, PauseIcon, TrashIcon, SaveIcon } from 'lucide-react'
import { SubtitleVideo } from '@/subtitle-remotion/compositions/SubtitleVideo'
import { SUBTITLE_PRESETS, DEFAULT_STYLE } from '@/subtitle-remotion/presets'
import type { SubtitlePreset } from '@/subtitle-remotion/types'
import { parseSRT } from '@/subtitle-remotion/utils/srt-parser'
import { getAllFontOptions, BUILTIN_FONTS } from '@/subtitle-remotion/fonts'
import type { SubtitleStyle, SRTEntry } from '@/subtitle-remotion/types'
import Link from 'next/link'
import { getAuthHeaders } from '@/lib/utils/auth-headers'
import { useSignedUrl } from '@/lib/hooks/use-signed-url'

interface BgmItem {
  id: number
  name: string
  filePath: string
  duration: number
  fileSize: number
}

interface PackagingClientProps {
  taskId: number
  videoCosKey: string
}

const STORAGE_KEY = 'custom-subtitle-presets'

function loadCustomPresets(): SubtitlePreset[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function saveCustomPresetsToStorage(presets: SubtitlePreset[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(presets))
}

export function PackagingClient({ taskId, videoCosKey }: PackagingClientProps) {
  const [style, setStyle] = useState<SubtitleStyle>(DEFAULT_STYLE)
  const [subtitles, setSubtitles] = useState<SRTEntry[]>([])
  const [customPresets, setCustomPresets] = useState<SubtitlePreset[]>(loadCustomPresets)
  const [presetName, setPresetName] = useState('')
  const [loading, setLoading] = useState(true)
  const [rendering, setRendering] = useState(false)
  const [renderProgress, setRenderProgress] = useState(0)
  const [videoDuration, setVideoDuration] = useState(10)
  const abortControllerRef = useRef<AbortController | null>(null)

  const [bgmList, setBgmList] = useState<BgmItem[]>([])
  const [selectedBgmId, setSelectedBgmId] = useState<number | null>(null)
  const [bgmVolume, setBgmVolume] = useState(50)
  const [bgmFadeIn, setBgmFadeIn] = useState(0)
  const [bgmFadeOut, setBgmFadeOut] = useState(0)
  const [uploadingBgm, setUploadingBgm] = useState(false)
  const [previewPlaying, setPreviewPlaying] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const selectedBgm = bgmList.find((b) => b.id === selectedBgmId) ?? null
  const { url: videoSignedUrl } = useSignedUrl(videoCosKey)
  const { url: bgmSignedUrl } = useSignedUrl(selectedBgm?.filePath)

  useEffect(() => {
    let cancelled = false

    fetch(`/api/tasks/${taskId}/srt`, { headers: getAuthHeaders() })
      .then((res) => (res.ok ? res.json() : null))
      .then(({ data }) => {
        if (cancelled || !data) return
        const parsed = parseSRT(data.srt)
        setSubtitles(parsed)
        if (parsed.length > 0) {
          const lastEntry = parsed[parsed.length - 1]
          setVideoDuration(Math.ceil(lastEntry.endTime) + 1)
        }
      })
      .catch((error) => console.error('Failed to fetch SRT:', error))
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => { cancelled = true }
  }, [taskId])

  useEffect(() => {
    let cancelled = false
    fetch('/api/bgm', { headers: getAuthHeaders() })
      .then((res) => (res.ok ? res.json() : null))
      .then(({ data } = {}) => {
        if (!cancelled && data) setBgmList(data)
      })
      .catch((error) => console.error('Failed to fetch BGM list:', error))
    return () => { cancelled = true }
  }, [])

  const handleBgmUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploadingBgm(true)
    try {
      const formData = new FormData()
      formData.append('file', file)

      const res = await fetch('/api/bgm', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: formData,
      })

      if (res.ok) {
        const { data } = await res.json()
        setBgmList((prev) => [data, ...prev])
        setSelectedBgmId(data.id)
      }
    } catch (error) {
      console.error('Failed to upload BGM:', error)
    } finally {
      setUploadingBgm(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleDeleteBgm = async (id: number) => {
    stopPreview()
    try {
      const res = await fetch(`/api/bgm/${id}`, { method: 'DELETE', headers: getAuthHeaders() })
      if (res.ok) {
        setBgmList((prev) => prev.filter((bgm) => bgm.id !== id))
        if (selectedBgmId === id) {
          setSelectedBgmId(null)
        }
      }
    } catch (error) {
      console.error('Failed to delete BGM:', error)
    }
  }

  const togglePreview = () => {
    if (previewPlaying) {
      stopPreview()
    } else {
      startPreview()
    }
  }

  const startPreview = () => {
    if (!selectedBgmId || !bgmSignedUrl) return
    stopPreview()
    const audio = new Audio(bgmSignedUrl)
    audio.volume = bgmVolume / 100
    audio.addEventListener('ended', () => setPreviewPlaying(false))
    audio.play()
    audioRef.current = audio
    setPreviewPlaying(true)
  }

  const stopPreview = () => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.src = ''
      audioRef.current = null
    }
    setPreviewPlaying(false)
  }

  const handlePresetSelect = (presetId: string) => {
    const preset = SUBTITLE_PRESETS.find((p) => p.id === presetId) ?? customPresets.find((p) => p.id === presetId)
    if (preset) {
      setStyle(preset.style)
    }
  }

  const handleSavePreset = () => {
    const name = presetName.trim() || `自定义 ${customPresets.length + 1}`
    const newPreset: SubtitlePreset = {
      id: `custom-${Date.now()}`,
      name,
      preview: '自定义',
      style: { ...style },
    }
    const updated = [newPreset, ...customPresets]
    setCustomPresets(updated)
    saveCustomPresetsToStorage(updated)
    setPresetName('')
  }

  const handleDeleteCustomPreset = (id: string) => {
    const updated = customPresets.filter((p) => p.id !== id)
    setCustomPresets(updated)
    saveCustomPresetsToStorage(updated)
  }

  const updateStyle = (updates: Partial<SubtitleStyle>) => {
    setStyle((prev) => ({ ...prev, ...updates }))
  }

  const fontOptions = getAllFontOptions()
  const selectedBuiltInFont = BUILTIN_FONTS.find((f) => f.fontFamily === style.fontFamily)
  const customFont = selectedBuiltInFont
    ? { fontFamily: selectedBuiltInFont.fontFamily, fontUrl: selectedBuiltInFont.url }
    : undefined

  const handleRender = async () => {
    setRendering(true)
    setRenderProgress(0)
    const abortController = new AbortController()
    abortControllerRef.current = abortController

    try {
      if (!videoSignedUrl) return
      const videoRes = await fetch(videoSignedUrl)
      const videoBlob = await videoRes.blob()
      const videoBlobUrl = URL.createObjectURL(videoBlob)

      let bgmBlobUrl: string | undefined
      if (selectedBgm && bgmSignedUrl) {
        const bgmRes = await fetch(bgmSignedUrl)
        const bgmBlob = await bgmRes.blob()
        bgmBlobUrl = URL.createObjectURL(bgmBlob)
      }

      const { renderMediaOnWeb } = await import('@remotion/web-renderer')
      const result = await renderMediaOnWeb({
        composition: {
          id: 'SubtitleVideo',
          component: SubtitleVideo as unknown as React.FC<Record<string, unknown>>,
          durationInFrames: videoDuration * 30,
          fps: 30,
          width: 1080,
          height: 1920,
          defaultProps: {
            videoSrc: '',
            subtitles: [],
            style: DEFAULT_STYLE,
            bgmVolume: 50,
            bgmFadeIn: 0,
            bgmFadeOut: 0,
          },
        },
        inputProps: {
          videoSrc: videoBlobUrl,
          subtitles,
          style,
          bgmSrc: bgmBlobUrl,
          bgmVolume,
          bgmFadeIn,
          bgmFadeOut,
          customFont,
        },
        videoCodec: 'h264',
        container: 'mp4',
        licenseKey: 'free-license',
        signal: abortController.signal,
        onProgress: (progress) => {
          setRenderProgress(Math.round(progress.progress * 100))
        },
      })

      const blob = await result.getBlob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `video-${taskId}-subtitled.mp4`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      URL.revokeObjectURL(videoBlobUrl)
      if (bgmBlobUrl) URL.revokeObjectURL(bgmBlobUrl)
    } catch (error) {
      if ((error as Error).name !== 'AbortError') {
        console.error('Render failed:', error)
      }
    } finally {
      setRendering(false)
      setRenderProgress(0)
      abortControllerRef.current = null
    }
  }

  const handleCancelRender = () => {
    abortControllerRef.current?.abort()
  }

  return (
    <div className="flex flex-col gap-6 h-[calc(100vh-8rem)]">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/tasks">
            <ArrowLeftIcon />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold">视频包装 - 任务 #{taskId}</h1>
          <p className="text-muted-foreground">预览并自定义字幕样式</p>
        </div>
      </div>

      <div className="flex-1 flex gap-6 min-h-0 h-full">
        <Card className="flex-1 flex flex-col">
          <CardHeader className="border-b">
            <CardTitle>预览</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex items-center justify-center bg-black rounded-b-lg p-4">
            {loading || !videoSignedUrl ? (
              <Loader2Icon className="animate-spin text-white" />
            ) : subtitles.length > 0 ? (
              <Player
                component={SubtitleVideo as unknown as React.FC<Record<string, unknown>>}
                inputProps={{
                  videoSrc: videoSignedUrl ?? '',
                  subtitles,
                  style,
                  bgmSrc: bgmSignedUrl ?? undefined,
                  bgmVolume,
                  customFont,
                }}
                durationInFrames={videoDuration * 30}
                fps={30}
                compositionWidth={1080}
                compositionHeight={1920}
                style={{
                  height: '100%',
                  aspectRatio: '9/16',
                }}
                controls
                autoPlay={false}
              />
            ) : (
              <p className="text-white">暂无字幕数据</p>
            )}
          </CardContent>
        </Card>

        <Card className="w-80 flex flex-col min-h-0 overflow-hidden">
          <CardHeader className="border-b">
            <CardTitle>样式设置</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col gap-4 overflow-y-auto min-h-0 pt-4">
            <Tabs defaultValue="presets" className="flex-1 flex flex-col">
              <TabsList className="w-full">
                <TabsTrigger value="presets" className="flex-1">预设模板</TabsTrigger>
                <TabsTrigger value="custom" className="flex-1">自定义</TabsTrigger>
                <TabsTrigger value="bgm" className="flex-1">BGM</TabsTrigger>
              </TabsList>

              <TabsContent value="presets" className="space-y-3 mt-4 min-h-0">
                {SUBTITLE_PRESETS.map((preset) => (
                  <Button
                    key={preset.id}
                    variant={style === preset.style ? 'default' : 'outline'}
                    className="w-full justify-start"
                    onClick={() => handlePresetSelect(preset.id)}
                  >
                    <span className="font-medium">{preset.name}</span>
                    <span className="ml-2 text-muted-foreground text-xs">{preset.preview}</span>
                  </Button>
                ))}
                {customPresets.length > 0 && (
                  <div className="pt-2 border-t">
                    <p className="text-xs text-muted-foreground mb-2">我的预设</p>
                    {customPresets.map((preset) => (
                      <div key={preset.id} className="flex gap-1 mb-2">
                        <Button
                          variant={style === preset.style ? 'default' : 'outline'}
                          className="flex-1 justify-start"
                          onClick={() => handlePresetSelect(preset.id)}
                        >
                          <span className="font-medium">{preset.name}</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="shrink-0"
                          onClick={() => handleDeleteCustomPreset(preset.id)}
                        >
                          <TrashIcon className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="custom" className="space-y-4 mt-4 min-h-0">
                <div className="space-y-2">
                  <Label>字体大小</Label>
                  <Input
                    type="number"
                    value={style.fontSize}
                    onChange={(e) => updateStyle({ fontSize: Number(e.target.value) })}
                    min={12}
                    max={72}
                  />
                </div>

                <div className="space-y-2">
                  <Label>字体</Label>
                  <Select value={style.fontFamily} onValueChange={(v) => updateStyle({ fontFamily: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {fontOptions.map((font) => (
                        <SelectItem key={font.value} value={font.value}>
                          {font.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>文字颜色</Label>
                  <Input
                    type="color"
                    value={style.color}
                    onChange={(e) => updateStyle({ color: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label>描边颜色</Label>
                  <Input
                    type="color"
                    value={style.strokeColor}
                    onChange={(e) => updateStyle({ strokeColor: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label>描边宽度</Label>
                  <Input
                    type="number"
                    value={style.strokeWidth}
                    onChange={(e) => updateStyle({ strokeWidth: Number(e.target.value) })}
                    min={0}
                    max={10}
                  />
                </div>

                <div className="space-y-2">
                  <Label>阴影模糊</Label>
                  <Input
                    type="number"
                    value={style.shadowBlur}
                    onChange={(e) => updateStyle({ shadowBlur: Number(e.target.value) })}
                    min={0}
                    max={30}
                  />
                </div>

                <div className="space-y-2">
                  <Label>位置</Label>
                  <Select value={style.position} onValueChange={(v: 'top' | 'center' | 'bottom') => updateStyle({ position: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="top">顶部</SelectItem>
                      <SelectItem value="center">居中</SelectItem>
                      <SelectItem value="bottom">底部</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-2">
                    <Label>X 偏移</Label>
                    <Input
                      type="number"
                      value={style.positionOffsetX}
                      onChange={(e) => updateStyle({ positionOffsetX: Number(e.target.value) })}
                      min={-500}
                      max={500}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Y 偏移</Label>
                    <Input
                      type="number"
                      value={style.positionOffsetY}
                      onChange={(e) => updateStyle({ positionOffsetY: Number(e.target.value) })}
                      min={-500}
                      max={500}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>背景颜色</Label>
                  <Input
                    type="color"
                    value={style.backgroundColor}
                    onChange={(e) => updateStyle({ backgroundColor: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label>背景大小 ({style.backgroundPadding}px)</Label>
                  <Input
                    type="range"
                    value={style.backgroundPadding}
                    onChange={(e) => updateStyle({ backgroundPadding: Number(e.target.value) })}
                    min={0}
                    max={50}
                    step={1}
                  />
                  <p className="text-xs text-muted-foreground">设为 0 则无背景</p>
                </div>

                <div className="space-y-2">
                  <Label>背景透明度 ({style.backgroundOpacity}%)</Label>
                  <Input
                    type="range"
                    value={style.backgroundOpacity}
                    onChange={(e) => updateStyle({ backgroundOpacity: Number(e.target.value) })}
                    min={0}
                    max={100}
                    step={5}
                  />
                </div>

                <div className="space-y-2">
                  <Label>背景圆角 ({style.borderRadius}px)</Label>
                  <Input
                    type="range"
                    value={style.borderRadius}
                    onChange={(e) => updateStyle({ borderRadius: Number(e.target.value) })}
                    min={0}
                    max={50}
                    step={1}
                  />
                </div>

                <div className="space-y-2">
                  <Label>动画效果</Label>
                  <Select value={style.animation} onValueChange={(v: 'none' | 'fade' | 'slide' | 'typewriter') => updateStyle({ animation: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">无</SelectItem>
                      <SelectItem value="fade">淡入淡出</SelectItem>
                      <SelectItem value="slide">滑入</SelectItem>
                      <SelectItem value="typewriter">打字机</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2 pt-2 border-t">
                  <Label>预设名称</Label>
                  <div className="flex gap-2">
                    <Input
                      value={presetName}
                      onChange={(e) => setPresetName(e.target.value)}
                      placeholder="输入名称（可选）"
                    />
                    <Button variant="outline" onClick={handleSavePreset}>
                      <SaveIcon className="mr-2 h-4 w-4" />
                      保存
                    </Button>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="bgm" className="space-y-4 mt-4 min-h-0">
                <div className="space-y-2">
                  <Label>选择 BGM</Label>
                  <div className="flex gap-2">
                    <Select
                      value={selectedBgmId?.toString() || 'none'}
                      onValueChange={(v) => {
                        const id = v === 'none' ? null : Number(v)
                        setSelectedBgmId(id)
                        stopPreview()
                      }}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="选择背景音乐" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">无</SelectItem>
                        {bgmList.map((bgm) => (
                          <SelectItem key={bgm.id} value={bgm.id.toString()}>
                            {bgm.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".mp3,.wav,.m4a,.ogg,.flac,.aac"
                      className="hidden"
                      onChange={handleBgmUpload}
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingBgm}
                    >
                      {uploadingBgm ? (
                        <Loader2Icon className="animate-spin" />
                      ) : (
                        <UploadIcon />
                      )}
                    </Button>
                  </div>
                </div>

                {selectedBgmId && (
                  <>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={togglePreview}
                      >
                        {previewPlaying ? (
                          <>
                            <PauseIcon className="mr-2 h-4 w-4" />
                            停止预览
                          </>
                        ) : (
                          <>
                            <PlayIcon className="mr-2 h-4 w-4" />
                            预览 BGM
                          </>
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleDeleteBgm(selectedBgmId)}
                      >
                        <TrashIcon className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="space-y-2">
                      <Label>音量 ({bgmVolume}%)</Label>
                      <Input
                        type="range"
                        value={bgmVolume}
                        onChange={(e) => setBgmVolume(Number(e.target.value))}
                        min={0}
                        max={100}
                        step={5}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>淡入时间 (秒)</Label>
                      <Input
                        type="number"
                        value={bgmFadeIn}
                        onChange={(e) => setBgmFadeIn(Number(e.target.value))}
                        min={0}
                        max={10}
                        step={0.5}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>淡出时间 (秒)</Label>
                      <Input
                        type="number"
                        value={bgmFadeOut}
                        onChange={(e) => setBgmFadeOut(Number(e.target.value))}
                        min={0}
                        max={10}
                        step={0.5}
                      />
                    </div>
                  </>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
          <div className="p-4 border-t space-y-2">
            {rendering && (
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>合成进度</span>
                  <span>{renderProgress}%</span>
                </div>
                <div className="w-full bg-secondary rounded-full h-2">
                  <div
                    className="bg-primary h-2 rounded-full transition-all duration-300"
                    style={{ width: `${renderProgress}%` }}
                  />
                </div>
              </div>
            )}
            <div className="flex gap-2">
              <Button
                className="flex-1"
                size="lg"
                onClick={handleRender}
                disabled={rendering || subtitles.length === 0}
              >
                {rendering ? (
                  <>
                    <Loader2Icon className="animate-spin mr-2" />
                    合成中 {renderProgress}%
                  </>
                ) : (
                  <>
                    <DownloadIcon className="mr-2" />
                    下载视频
                  </>
                )}
              </Button>
              {rendering && (
                <Button variant="destructive" size="lg" onClick={handleCancelRender}>
                  取消
                </Button>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
