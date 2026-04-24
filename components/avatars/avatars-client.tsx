"use client"

import { useMemo, useState } from "react"
import useSWR from "swr"
import { PlusIcon, PencilIcon } from "lucide-react"
import { toast } from "sonner"

import type { AvatarItem } from "@/lib/types"
import { requestJson } from "@/lib/utils/request"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { BotIcon } from "lucide-react"
import { AvatarFormDialog } from "@/components/avatars/avatar-form-dialog"
import { DeleteAvatarDialog } from "@/components/avatars/delete-avatar-dialog"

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
          <CardTitle>数字人管理</CardTitle>
          <CardDescription>维护数字人形象、语音文件和启用状态。</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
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
          {isLoading ? <AvatarTableSkeleton /> : null}
          {!isLoading && avatars.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <BotIcon />
                </EmptyMedia>
                <EmptyTitle>还没有数字人</EmptyTitle>
                <EmptyDescription>先新增一个数字人，再创建视频任务。</EmptyDescription>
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
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>名称</TableHead>
                  <TableHead>图片路径</TableHead>
                  <TableHead>语音路径</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>创建时间</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {avatars.map((avatar) => (
                  <TableRow key={avatar.id}>
                    <TableCell className="font-medium">{avatar.name}</TableCell>
                    <TableCell className="max-w-65 truncate">{avatar.avatarPath}</TableCell>
                    <TableCell className="max-w-65 truncate">{avatar.voicePath}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Badge variant={avatar.enable ? "default" : "secondary"}>
                          {avatar.enable ? "启用" : "禁用"}
                        </Badge>
                        <button
                          className="text-xs text-muted-foreground hover:text-foreground"
                          onClick={() => void onToggleEnable(avatar, !avatar.enable)}
                          type="button"
                        >
                          {avatar.enable ? "禁用" : "启用"}
                        </button>
                      </div>
                    </TableCell>
                    <TableCell>{new Date(avatar.createTime).toLocaleString()}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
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
                        <DeleteAvatarDialog avatar={avatar} onDeleted={() => void mutate()} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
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

function AvatarTableSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      {Array.from({ length: 4 }).map((_, index) => (
        <Skeleton key={index} className="h-12 w-full" />
      ))}
    </div>
  )
}
