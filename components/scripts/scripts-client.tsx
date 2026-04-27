"use client"

import { useMemo, useState } from "react"
import useSWR from "swr"
import { FileTextIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import type { ScriptItem } from "@/lib/types"
import { requestJson } from "@/lib/utils/request"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ScriptFormDialog } from "@/components/scripts/script-form-dialog"

type ScriptListResponse = {
  data: ScriptItem[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

const DEFAULT_PAGE_SIZE = 20
const PAGE_SIZE_OPTIONS = [10, 20, 50]

async function fetcher(url: string) {
  const response = await fetch(url)
  const payload = (await response.json().catch(() => null)) as
    | ScriptListResponse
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

export function ScriptsClient() {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const requestUrl = `/api/scripts/detail?page=${page}&pageSize=${pageSize}`
  const { data, isLoading, mutate, isValidating } = useSWR(requestUrl, fetcher, {
    keepPreviousData: true,
  })
  const scripts = useMemo(() => data?.data ?? [], [data])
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

  const remove = async (script: ScriptItem) => {
    try {
      await requestJson(`/api/scripts/${script.id}`, { method: "DELETE" })
      toast.success("文案已删除")
      await refreshCurrentPage()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "删除失败")
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <CardTitle>文案管理</CardTitle>
              <CardDescription>
                维护数字人视频所需文案，已被使用的文案不可删除。
              </CardDescription>
            </div>
            <div className="flex justify-end">
              <ScriptFormDialog onSuccess={() => void refreshCurrentPage()}>
                <Button>
                  <PlusIcon data-icon="inline-start" />
                  新增文案
                </Button>
              </ScriptFormDialog>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {isLoading ? <ScriptsSkeleton /> : null}
          {!isLoading && scripts.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <FileTextIcon />
                </EmptyMedia>
                <EmptyTitle>还没有文案</EmptyTitle>
                <EmptyDescription>
                  先沉淀几条文案，再分配给不同数字人。
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <ScriptFormDialog onSuccess={() => void refreshCurrentPage()}>
                  <Button>新增第一条文案</Button>
                </ScriptFormDialog>
              </EmptyContent>
            </Empty>
          ) : null}
          {!isLoading && scripts.length > 0 ? (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>内容</TableHead>
                    <TableHead>使用者</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead>创建时间</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {scripts.map((script) => (
                    <TableRow key={script.id}>
                      <TableCell>{script.id}</TableCell>
                      <TableCell className="max-w-130 whitespace-normal">
                        {script.content}
                      </TableCell>
                      <TableCell>
                        {script.avatarName ?? (script.used ? "数字人已删除" : "-")}
                      </TableCell>
                      <TableCell>
                        <Badge variant={script.used ? "secondary" : "outline"}>
                          {script.used ? "已使用" : "未使用"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {new Date(script.createTime).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end">
                          <Button
                            variant="destructive"
                            size="sm"
                            disabled={script.used}
                            onClick={() => void remove(script)}
                          >
                            <Trash2Icon data-icon="inline-start" />
                            删除
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="flex flex-col gap-3 border-t pt-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
                  <div className="text-sm text-muted-foreground">
                    第 {pagination?.page ?? page} / {totalPages} 页，共{" "}
                    {pagination?.total ?? scripts.length} 条
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span>每页</span>
                    <Select
                      value={String(pageSize)}
                      onValueChange={handlePageSizeChange}
                    >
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

function ScriptsSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      {Array.from({ length: 4 }).map((_, index) => (
        <Skeleton key={index} className="h-12 w-full" />
      ))}
    </div>
  )
}
