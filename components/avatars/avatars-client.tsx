"use client"

import Image from "next/image"
import { useMemo, useState } from "react"
import useSWR from "swr"
import { BotIcon, PencilIcon, PlusIcon } from "lucide-react"
import { toast } from "sonner"

import type { AvatarItem } from "@/lib/types"
import { requestJson } from "@/lib/utils/request"
import { AvatarFormDialog } from "@/components/avatars/avatar-form-dialog"
import { DeleteAvatarDialog } from "@/components/avatars/delete-avatar-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { PhotoProvider, PhotoView } from "react-photo-view"

const fetcher = (url: string) => requestJson<AvatarItem[]>(url)

export function AvatarsClient() {
  const { data, isLoading, mutate } = useSWR("/api/avatars", fetcher)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<AvatarItem | null>(null)

  const avatars = useMemo(() => data ?? [], [data])

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen)
    if (!nextOpen) {
      setEditing(null)
    }
  }

  const onToggleEnable = async (avatar: AvatarItem, enable: boolean) => {
    try {
      await requestJson(`/api/avatars/${avatar.id}`, {
        method: "PATCH",
        body: JSON.stringify({ enable }),
      })
      toast.success(enable ? "已启用数字人" : "已禁用数字人")
      void mutate()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "更新失败")
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <CardTitle>数字人管理</CardTitle>
              <CardDescription>
                维护数字人形象、语音文件和启用状态。
              </CardDescription>
            </div>
            <div className="flex justify-end">
              <Button
                onClick={() => {
                  setEditing(null)
                  setOpen(true)
                }}
              >
                <PlusIcon data-icon="inline-start" />
                新增数字人
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {isLoading ? <AvatarCardSkeleton /> : null}
          {!isLoading && avatars.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <BotIcon />
                </EmptyMedia>
                <EmptyTitle>还没有数字人</EmptyTitle>
                <EmptyDescription>
                  先新增一个数字人，再创建视频任务。
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button
                  onClick={() => {
                    setEditing(null)
                    setOpen(true)
                  }}
                >
                  立即新增
                </Button>
              </EmptyContent>
            </Empty>
          ) : null}
          {!isLoading && avatars.length > 0 ? (
            <div className="grid gap-4 xl:grid-cols-5">
              {avatars.map((avatar) => {
                const imageUrl = `/api/avatars/${avatar.id}/image?v=${encodeURIComponent(avatar.avatarPath)}`
                const voiceUrl = `/api/avatars/${avatar.id}/voice?v=${encodeURIComponent(avatar.voicePath)}`

                return (
                  <Card key={avatar.id} size="sm">
                    <CardHeader className="border-b">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex flex-col gap-1">
                          <CardTitle className="text-base">
                            {avatar.name}
                          </CardTitle>
                          <CardDescription>
                            {new Date(avatar.createTime).toLocaleString()}
                          </CardDescription>
                        </div>
                        <Badge variant={avatar.enable ? "default" : "secondary"}>
                          {avatar.enable ? "启用" : "禁用"}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4">
                      <div>
                        <div className="overflow-hidden rounded-md border bg-muted/30">
                          <PhotoProvider>
                            <PhotoView src={imageUrl}>
                              <Image
                                src={imageUrl}
                                alt={avatar.name}
                                width={168}
                                height={168}
                                unoptimized
                                className="h-auto max-h-80 w-full object-cover"
                              />
                            </PhotoView>
                          </PhotoProvider>
                        </div>
                        <audio
                          key={voiceUrl}
                          controls
                          preload="metadata"
                          className="mt-2 w-full"
                        >
                          <source src={voiceUrl} />
                        </audio>
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-3 border-t pt-4">
                        <div className="flex flex-wrap justify-end gap-2">
                          <DeleteAvatarDialog
                            avatar={avatar}
                            onDeleted={() => void mutate()}
                          />
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditing(avatar)
                              setOpen(true)
                            }}
                          >
                            <PencilIcon data-icon="inline-start" />
                            编辑
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          ) : null}
        </CardContent>
      </Card>
      <AvatarFormDialog
        key={`${editing?.id ?? "new"}-${open ? "open" : "closed"}`}
        avatar={editing}
        open={open}
        onOpenChange={handleOpenChange}
        onSuccess={() => void mutate()}
      />
    </div>
  )
}

function AvatarCardSkeleton() {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      {Array.from({ length: 4 }).map((_, index) => (
        <Skeleton key={index} className="h-80 w-full" />
      ))}
    </div>
  )
}
