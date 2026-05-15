"use client"

import Image from "next/image"
import { useMemo, useState } from "react"
import useSWR from "swr"
import { CheckIcon, ChevronDownIcon, Loader2Icon } from "lucide-react"

import type { AvatarItem } from "@/lib/types"
import { authFetcher } from "@/lib/utils/auth-fetcher"
import { useSignedUrl } from "@/lib/hooks/use-signed-url"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { cn } from "@/lib/utils"

type AvatarListResponse = {
  data: AvatarItem[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

type AvatarPickerFieldProps = {
  id: string
  value: string
  onChange: (value: string) => void
}

type SelectedAvatarSnapshot = Pick<AvatarItem, "id" | "name" | "avatarPath">

const PAGE_SIZE = 8

function AvatarPickerImage({ avatarPath, name, width, height, className }: {
  avatarPath: string
  name: string
  width: number
  height: number
  className?: string
}) {
  const { url } = useSignedUrl(avatarPath)
  return (
    <Image
      src={url ?? "/placeholder.svg"}
      alt={name}
      width={width}
      height={height}
      unoptimized
      className={className}
    />
  )
}

export function AvatarPickerField({ id, value, onChange }: AvatarPickerFieldProps) {
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState(1)
  const [selectedAvatar, setSelectedAvatar] = useState<SelectedAvatarSnapshot | null>(null)
  const requestUrl = `/api/avatars?page=${page}&pageSize=${PAGE_SIZE}&enable=true`
  const { data, isLoading, isValidating, error } = useSWR(requestUrl, authFetcher<AvatarListResponse>, {
    keepPreviousData: true,
  })

  const avatars = useMemo(() => data?.data ?? [], [data])
  const pagination = data?.pagination
  const totalPages = pagination?.totalPages ?? 1
  const displayedAvatar =
    value.length === 0
      ? null
      : selectedAvatar?.id === Number(value)
        ? selectedAvatar
        : avatars.find((item) => String(item.id) === value) ?? null

  const handleSelect = (avatarId: string) => {
    const avatar = avatars.find((item) => String(item.id) === avatarId)

    if (avatar) {
      setSelectedAvatar({
        id: avatar.id,
        name: avatar.name,
        avatarPath: avatar.avatarPath,
      })
    }

    onChange(avatarId)
    setOpen(false)
  }

  const goToPreviousPage = () => {
    setPage((current) => Math.max(current - 1, 1))
  }

  const goToNextPage = () => {
    setPage((current) => Math.min(current + 1, totalPages))
  }

  return (
    <div className="flex flex-col gap-3">
      <Button
        id={id}
        type="button"
        variant="outline"
        className="w-full justify-between"
        onClick={() => setOpen(true)}
      >
        <span className="truncate text-left">
          {displayedAvatar ? displayedAvatar.name : "选择数字人"}
        </span>
        <ChevronDownIcon />
      </Button>
      {displayedAvatar ? (
        <div className="w-fit overflow-hidden rounded-xl border bg-muted/20">
          <div className="aspect-square overflow-hidden border-b bg-muted/30">
            <AvatarPickerImage
              avatarPath={displayedAvatar.avatarPath}
              name={displayedAvatar.name}
              width={320}
              height={320}
              className="h-full w-full object-contain"
            />
          </div>
        </div>
      ) : null}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl!">
          <DialogHeader>
            <DialogTitle>选择数字人</DialogTitle>
            <DialogDescription>从启用的数字人中选择一个用于当前任务项。</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            {isLoading ? (
              <div className="flex h-40 items-center justify-center text-sm text-muted-foreground">
                <Loader2Icon className="mr-2 animate-spin" />
                正在加载数字人
              </div>
            ) : null}
            {!isLoading && error ? (
              <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                {error instanceof Error ? error.message : "数字人加载失败"}
              </div>
            ) : null}
            {!isLoading && !error && avatars.length === 0 ? (
              <div className="rounded-lg border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
                当前没有可用数字人
              </div>
            ) : null}
            {!isLoading && !error && avatars.length > 0 ? (
              <>
                <div className="grid max-h-[70vh] gap-3 overflow-y-auto pr-1 sm:grid-cols-4">
                  {avatars.map((avatar) => {
                    const selected = String(avatar.id) === value

                    return (
                      <button
                        key={avatar.id}
                        type="button"
                        className={cn(
                          "overflow-hidden rounded-xl border text-left transition hover:border-primary/50 hover:bg-muted/30",
                          selected && "border-primary ring-1 ring-primary/30"
                        )}
                        onClick={() => handleSelect(String(avatar.id))}
                      >
                        <div className="h-68 overflow-hidden border-b bg-muted/30">
                          <AvatarPickerImage
                            avatarPath={avatar.avatarPath}
                            name={avatar.name}
                            width={320}
                            height={180}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="flex items-center justify-between gap-3 px-3 py-3">
                          <span className="truncate text-sm font-medium">{avatar.name}</span>
                          {selected ? <CheckIcon className="size-4 text-primary" /> : null}
                        </div>
                      </button>
                    )
                  })}
                </div>
                <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-sm text-muted-foreground">
                    第 {pagination?.page ?? page} / {totalPages} 页，共 {pagination?.total ?? avatars.length} 条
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
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
