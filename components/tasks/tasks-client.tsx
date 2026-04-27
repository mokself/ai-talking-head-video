"use client"

import Image from "next/image"
import useSWR from "swr"
import { RefreshCcwIcon, VideoIcon, DownloadIcon } from "lucide-react"

import type { TaskItem } from "@/lib/types"
import { requestJson } from "@/lib/utils/request"
import { TaskStatusBadge } from "@/components/common/task-status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

const fetcher = (url: string) => requestJson<TaskItem[]>(url)

export function TasksClient() {
  const { data, isLoading, mutate } = useSWR("/api/tasks/poll", fetcher, {
    refreshInterval: 8000,
  })

  const tasks = data ?? []

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle>任务记录</CardTitle>
              <CardDescription>进行中和已完成的任务记录</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={() => void mutate()}>
              <RefreshCcwIcon data-icon="inline-start" />
              立即刷新
            </Button>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {isLoading ? <TasksSkeleton /> : null}
          {!isLoading && tasks.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <VideoIcon />
                </EmptyMedia>
                <EmptyTitle>还没有任务记录</EmptyTitle>
                <EmptyDescription>创建第一条视频任务后，这里会显示处理进度与结果。</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : null}
          {!isLoading && tasks.length > 0 ? (
            <div className="grid gap-4 lg:grid-cols-4 2xl:grid-cols-5">
              {tasks.map((task) => (
                <TaskCard key={task.genTaskId} task={task} />
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}

function TaskCard({ task }: { task: TaskItem }) {
  return (
    <Card size="sm" className="overflow-hidden">
      <CardHeader className="border-b">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <CardTitle className="text-base">任务 #{task.genTaskId} {task.avatarName ?? "数字人已删除"}</CardTitle>
            <CardDescription>{new Date(task.createTime).toLocaleString()}</CardDescription>
          </div>
          <div className="flex items-center flex-col gap-2">
            <TaskStatusBadge status={task.status} />
            {task.status === "SUCCESS" && task.outputPath && task.runninghubId ? (
              <Button asChild size="xs" variant="secondary" className="rounded-full">
                <a href={`/api/tasks/${task.runninghubId}/video`} download={`${task.avatarName ?? "video"}-${task.genTaskId}.mp4`}>
                  <DownloadIcon />
                  下载
                </a>
              </Button>
            ) : null}
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <TaskMedia task={task} />
        <div className="space-y-3">
          <div className="space-y-1">
            <TaskScriptPreview content={task.scriptContent} />
          </div>
          {task.promptTips ? (
            <div className="rounded-md border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
              {task.promptTips}
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}

function TaskMedia({ task }: { task: TaskItem }) {
  const canPlayVideo = task.status === "SUCCESS" && Boolean(task.outputPath)
  const imageUrl = task.avatarId ? `/api/avatars/${task.avatarId}/image` : null
  const alt = task.avatarName ? `${task.avatarName} 预览` : "任务预览"

  if (canPlayVideo) {
    return (
      <div className="overflow-hidden rounded-md border bg-black">
        <video
          controls
          preload="metadata"
          className="aspect-9/16 w-full bg-black object-cover"
          src={`/api/tasks/${task.runninghubId}/video`}
        />
      </div>
    )
  }

  if (!imageUrl) {
    return <div className="rounded-md border bg-muted/30 px-4 py-10 text-center text-sm text-muted-foreground">无预览</div>
  }

  return (
    <div className="overflow-hidden rounded-md border bg-muted/30">
      <Image src={imageUrl} alt={alt} width={640} height={360} unoptimized className="aspect-9/16 w-full object-cover" />
    </div>
  )
}

function TaskScriptPreview({ content }: { content: string | null | undefined }) {
  if (!content) {
    return <div className="text-sm text-muted-foreground">-</div>
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className="cursor-default truncate text-sm whitespace-nowrap">{content}</div>
      </TooltipTrigger>
      <TooltipContent className="max-w-md whitespace-pre-wrap wrap-break-word">{content}</TooltipContent>
    </Tooltip>
  )
}

function TasksSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <Skeleton key={index} className="h-105 w-full" />
      ))}
    </div>
  )
}
