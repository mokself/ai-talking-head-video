"use client"

import Image from "next/image"
import { useMemo, useState } from "react"
import useSWR from "swr"
import { BotIcon, PencilIcon, PlusIcon, VideoIcon } from "lucide-react"

import type { AvatarItem } from "@/lib/types"
import { authFetcher } from "@/lib/utils/auth-fetcher"
import { useSignedUrl } from "@/lib/hooks/use-signed-url"
import { AvatarFormDialog } from "@/components/avatars/avatar-form-dialog"
import { DeleteAvatarDialog } from "@/components/avatars/delete-avatar-dialog"
import { GenerateVideoDialog } from "@/components/avatars/generate-video-dialog"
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
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { Skeleton } from "@/components/ui/skeleton"
import { PhotoProvider, PhotoView } from "react-photo-view"

type AvatarListResponse = {
  data: AvatarItem[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

const PAGE_SIZE = 10

export function AvatarsClient() {
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<AvatarItem | null>(null)
  const [generating, setGenerating] = useState<AvatarItem | null>(null)
  const requestUrl = `/api/avatars?page=${page}&pageSize=${PAGE_SIZE}`
  const { data, isLoading, mutate, isValidating } = useSWR(
    requestUrl,
    authFetcher<AvatarListResponse>,
    {
      keepPreviousData: true,
    }
  )

  const avatars = useMemo(() => data?.data ?? [], [data])
  const pagination = data?.pagination
  const totalPages = pagination?.totalPages ?? 1

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen)
    if (!nextOpen) {
      setEditing(null)
    }
  }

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

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <CardTitle>数字人管理</CardTitle>
              <CardDescription>
                维护数字人形象、声音文件和启用状态。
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
                新增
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
            <>
              <div className="grid gap-4 xl:grid-cols-5">
                {avatars.map((avatar) => (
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
                          <Badge
                            variant={avatar.enable ? "default" : "secondary"}
                          >
                            {avatar.enable ? "启用" : "禁用"}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="flex flex-col gap-4">
                        <AvatarMedia avatar={avatar} />
                        <div className="flex flex-wrap items-center justify-end gap-3 border-t pt-4">
                          <div className="flex flex-wrap justify-end gap-2">
                            <DeleteAvatarDialog
                              avatar={avatar}
                              onDeleted={() => void refreshCurrentPage()}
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
                            <Button
                              size="sm"
                              onClick={() => setGenerating(avatar)}
                            >
                              <VideoIcon data-icon="inline-start" />
                              生成
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
              </div>
              <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm text-muted-foreground">
                  第 {pagination?.page ?? page} / {totalPages} 页，共{" "}
                  {pagination?.total ?? avatars.length} 条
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
      <AvatarFormDialog
        key={`${editing?.id ?? "new"}-${open ? "open" : "closed"}`}
        avatar={editing}
        open={open}
        onOpenChangeAction={handleOpenChange}
        onSuccessAction={() => void refreshCurrentPage()}
      />
      {generating ? (
        <GenerateVideoDialog
          key={generating.id}
          avatar={generating}
          open={true}
          onOpenChangeAction={(nextOpen) => {
            if (!nextOpen) setGenerating(null)
          }}
          onSuccessAction={() => void refreshCurrentPage()}
        />
      ) : null}
    </div>
  )
}

function AvatarMedia({ avatar }: { avatar: AvatarItem }) {
  const { url: imageUrl } = useSignedUrl(avatar.avatarPath)
  const { url: voiceUrl } = useSignedUrl(avatar.voicePath)

  return (
    <div>
      <div className="overflow-hidden rounded-md border bg-muted/30">
        <PhotoProvider>
          <PhotoView src={imageUrl ?? "/placeholder.svg"}>
            <Image
              src={imageUrl ?? "/placeholder.svg"}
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
        <source src={voiceUrl ?? undefined} />
      </audio>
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
