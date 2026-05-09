"use client"

import Image from "next/image"
import { useMemo, useState } from "react"
import useSWR from "swr"
import { RefreshCcwIcon, VideoIcon, DownloadIcon, MoreVerticalIcon, XIcon, CaptionsIcon } from "lucide-react"

import type { TaskItem } from "@/lib/types"
import { TaskStatusBadge } from "@/components/common/task-status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

type TaskListResponse = {
  data: TaskItem[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

const DEFAULT_PAGE_SIZE = 10
const PAGE_SIZE_OPTIONS = [10, 20, 50]

async function fetcher(url: string) {
  const response = await fetch(url)
  const payload = (await response.json().catch(() => null)) as
    | TaskListResponse
    | { message?: string }
    | null

  if (
    !response.ok ||
    !payload ||
    !("data" in payload) ||
    !("pagination" in payload)
  ) {
    throw new Error(
      payload && "message" in payload
        ? (payload.message ?? "请求失败")
        : "请求失败"
    )
  }

  return payload
}

export function TasksClient() {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const requestUrl = `/api/tasks/poll?page=${page}&pageSize=${pageSize}`
  const { data, isLoading, mutate, isValidating } = useSWR(requestUrl, fetcher, {
    refreshInterval: 8000,
    keepPreviousData: true,
  })

  const tasks = useMemo(() => data?.data ?? [], [data])
  const pagination = data?.pagination
  const totalPages = pagination?.totalPages ?? 1

  const refreshCurrentPage = async () => {
    const nextData = await mutate()

    if (page > 1 && nextData && nextData.data.length === 0) {
      setPage((current) => current - 1)
    }
  }

  const goToPreviousPage = () => {
    setPage((current) => Math.max(current - 1, 1))
  }

  const goToNextPage = () => {
    setPage((current) => Math.min(current + 1, totalPages))
  }

  const handlePageSizeChange = (value: string) => {
    setPageSize(Number(value))
    setPage(1)
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle>任务记录</CardTitle>
              <CardDescription>进行中和已完成的任务记录</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={() => void refreshCurrentPage()}>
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
            <>
              <div className="grid gap-4 lg:grid-cols-4 2xl:grid-cols-5">
                {tasks.map((task) => (
                  <TaskCard key={task.genTaskId} task={task} onRefresh={() => void mutate()} />
                ))}
              </div>
              <div className="flex flex-col gap-3 border-t pt-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
                  <div className="text-sm text-muted-foreground">
                    第 {pagination?.page ?? page} / {totalPages} 页，共 {pagination?.total ?? tasks.length} 条
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span>每页</span>
                    <Select value={String(pageSize)} onValueChange={handlePageSizeChange}>
                      <SelectTrigger size="sm" className="min-w-20">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PAGE_SIZE_OPTIONS.map((option) => (
                          <SelectItem key={option} value={String(option)}>
                            {option} 条
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Pagination className="mx-0 w-auto justify-end">
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        href="#"
                        onClick={(event) => {
                          event.preventDefault()
                          if (page <= 1 || isValidating) {
                            return
                          }

                          goToPreviousPage()
                        }}
                        aria-disabled={page <= 1 || isValidating}
                        className={
                          page <= 1 || isValidating
                            ? "pointer-events-none opacity-50"
                            : undefined
                        }
                      />
                    </PaginationItem>
                    <PaginationItem>
                      <PaginationNext
                        href="#"
                        onClick={(event) => {
                          event.preventDefault()
                          if (page >= totalPages || isValidating) {
                            return
                          }

                          goToNextPage()
                        }}
                        aria-disabled={page >= totalPages || isValidating}
                        className={
                          page >= totalPages || isValidating
                            ? "pointer-events-none opacity-50"
                            : undefined
                        }
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </div>
            </>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}

function TaskCard({ task, onRefresh }: { task: TaskItem; onRefresh: () => void }) {
  const cancelable = task.status === "CREATE" || task.status === "QUEUED" || task.status === "RUNNING"
  const canDownload = task.status === "SUCCESS" && Boolean(task.outputPath) && Boolean(task.runninghubId)
  const canPackaging = task.status === "SUCCESS" && Boolean(task.outputPath) && Boolean(task.runninghubId)
  const dropdownMenuShow = cancelable || canDownload || canPackaging

  const [cancelling, setCancelling] = useState(false)
  const handleCancel = async () => {
    if (cancelling || !task.runninghubId) return
    setCancelling(true)
    try {
      await fetch(`/api/tasks/${task.runninghubId}/cancel`, { method: "POST" })
      onRefresh()
    } finally {
      setCancelling(false)
    }
  }

  const [packaging, setPackaging] = useState(false)
  const handlePackaging = async () => {
    if (packaging || !task.runninghubId) return
    setPackaging(true)
    try {
      await fetch(`/api/tasks/${task.runninghubId}/packaging`, { method: "POST" })
      onRefresh()
    } finally {
      setPackaging(false)
    }
  }

  return (
    <Card size="sm" className="overflow-hidden">
      <CardHeader className="border-b">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <CardTitle className="text-base">任务 #{task.genTaskId} {task.avatarName ?? "数字人已删除"}</CardTitle>
            <CardDescription>{new Date(task.createTime).toLocaleString()}</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <TaskStatusBadge status={task.status} />
            {dropdownMenuShow && <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-8">
                  <MoreVerticalIcon />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {cancelable ? (
                  <DropdownMenuItem variant="destructive" disabled={cancelling} onSelect={() => void handleCancel()}>
                    <XIcon />
                    {cancelling ? "取消中..." : "取消"}
                  </DropdownMenuItem>
                ) : null}
                {canPackaging ? (
                  <DropdownMenuItem disabled={packaging} onSelect={() => void handlePackaging()}>
                    <CaptionsIcon />
                    {packaging ? "包装中..." : "包装"}
                  </DropdownMenuItem>
                ) : null}
                {canDownload ? (
                  <DropdownMenuItem asChild>
                    <a href={`/api/tasks/${task.runninghubId}/video`} download={`${task.avatarName ?? "video"}-${task.genTaskId}.mp4`}>
                      <DownloadIcon />
                      下载
                    </a>
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>}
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
