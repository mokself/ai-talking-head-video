"use client"

import useSWR from "swr"
import { PlusIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import type { ScriptItem } from "@/lib/types"
import { requestJson } from "@/lib/utils/request"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { FileTextIcon } from "lucide-react"
import { ScriptFormDialog } from "@/components/scripts/script-form-dialog"

const fetcher = (url: string) => requestJson<ScriptItem[]>(url)

export function ScriptsClient() {
  const { data, isLoading, mutate } = useSWR("/api/scripts", fetcher)
  const scripts = data ?? []

  const remove = async (script: ScriptItem) => {
    try {
      await requestJson(`/api/scripts/${script.id}`, { method: "DELETE" })
      toast.success("文案已删除")
      void mutate()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "删除失败")
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>文案管理</CardTitle>
          <CardDescription>维护可复用的视频文案，已被使用的文案不可删除。</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex justify-end">
            <ScriptFormDialog onSuccess={() => void mutate()}>
              <Button>
                <PlusIcon data-icon="inline-start" />
                新增文案
              </Button>
            </ScriptFormDialog>
          </div>
          {isLoading ? <ScriptsSkeleton /> : null}
          {!isLoading && scripts.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <FileTextIcon />
                </EmptyMedia>
                <EmptyTitle>还没有文案</EmptyTitle>
                <EmptyDescription>先沉淀几条文案，再分配给不同数字人。</EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <ScriptFormDialog onSuccess={() => void mutate()}>
                  <Button>新增第一条文案</Button>
                </ScriptFormDialog>
              </EmptyContent>
            </Empty>
          ) : null}
          {!isLoading && scripts.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>内容</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>创建时间</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {scripts.map((script) => (
                  <TableRow key={script.id}>
                    <TableCell>{script.id}</TableCell>
                    <TableCell className="max-w-[520px] whitespace-normal">{script.content}</TableCell>
                    <TableCell>
                      <Badge variant={script.used ? "secondary" : "outline"}>
                        {script.used ? "已使用" : "未使用"}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(script.createTime).toLocaleString()}</TableCell>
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
