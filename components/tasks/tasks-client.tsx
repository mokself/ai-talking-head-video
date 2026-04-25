"use client"

import Image from "next/image"
import useSWR from "swr"
import { RefreshCcwIcon, VideoIcon } from "lucide-react"

import type { TaskItem } from "@/lib/types"
import { requestJson } from "@/lib/utils/request"
import { TaskStatusBadge } from "@/components/common/task-status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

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
              <CardDescription>每 8 秒自动轮询一次任务状态，完成后自动切换为视频封面。</CardDescription>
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
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>预览</TableHead>
                  <TableHead>数字人</TableHead>
                  <TableHead>文案</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>RunningHub</TableHead>
                  <TableHead>结果</TableHead>
                  <TableHead>创建时间</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tasks.map((task) => (
                  <TableRow key={task.genTaskId}>
                    <TableCell className="font-medium">{task.genTaskId}</TableCell>
                    <TableCell>
                      <TaskPreview task={task} />
                    </TableCell>
                    <TableCell>
                      <div className="flex max-w-45 flex-col gap-1">
                        <div className="font-medium">{task.avatarName ?? "数字人已删除"}</div>
                        <div className="truncate text-xs text-muted-foreground">{task.avatarPath ?? "-"}</div>
                      </div>
                    </TableCell>
                    <TableCell className="max-w-90 whitespace-normal">{task.scriptContent ?? "-"}</TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-2">
                        <TaskStatusBadge status={task.status} />
                        {task.promptTips ? <div className="max-w-55 whitespace-normal text-xs text-muted-foreground">{task.promptTips}</div> : null}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1 text-sm">
                        <div>ID: {task.runninghubId ?? "-"}</div>
                        <div className="text-muted-foreground">任务号: {task.runninghubTaskId ?? "-"}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {task.outputPath ? (
                        <a
                          href={`/api/tasks/${task.runninghubId}/video`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm text-primary underline-offset-4 hover:underline"
                        >
                          查看视频
                        </a>
                      ) : (
                        <span className="text-sm text-muted-foreground">未生成</span>
                      )}
                    </TableCell>
                    <TableCell>{new Date(task.createTime).toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}

function TaskPreview({ task }: { task: TaskItem }) {
  const canLoadCover = task.status === "SUCCESS" && task.complete && Boolean(task.runninghubId) && Boolean(task.outputPath)
  const { data } = useSWR(
    canLoadCover ? `/api/tasks/${task.runninghubId}/cover` : null,
    (url: string) => requestJson<{ coverUrl: string }>(url),
    {
      revalidateOnFocus: false,
    }
  )

  const imageUrl = data?.coverUrl ?? (task.avatarId ? `/api/avatars/${task.avatarId}/image` : null)
  const alt = task.avatarName ? `${task.avatarName} 预览` : "任务预览"

  if (!imageUrl) {
    return <div className="text-sm text-muted-foreground">无预览</div>
  }

  return (
    <div className="overflow-hidden rounded-md border bg-muted/30">
      <Image src={imageUrl} alt={alt} width={112} height={64} unoptimized className="h-16 w-28 object-cover" />
    </div>
  )
}

function TasksSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      {Array.from({ length: 5 }).map((_, index) => (
        <Skeleton key={index} className="h-16 w-full" />
      ))}
    </div>
  )
}
