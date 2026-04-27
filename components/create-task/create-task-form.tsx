"use client"

import { useMemo, useState } from "react"
import useSWR from "swr"
import { toast } from "sonner"

import { requestJson } from "@/lib/utils/request"
import type { ScriptItem } from "@/lib/types"
import { AvatarPickerField } from "@/components/create-task/avatar-picker-field"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"

const scriptFetcher = (url: string) => requestJson<ScriptItem[]>(url)

type ExistingItemDraft = {
  avatarId: string
  mode: "existing"
  scriptId: string
}

type DirectItemDraft = {
  avatarId: string
  mode: "direct"
  content: string
}

type ItemDraft = ExistingItemDraft | DirectItemDraft

function createDraft(): ItemDraft {
  return {
    avatarId: "",
    mode: "direct",
    content: "",
  }
}

export function CreateTaskForm() {
  const { data: scriptsData, isLoading: scriptsLoading, mutate: mutateScripts } = useSWR("/api/scripts?used=false", scriptFetcher)
  const [item, setItem] = useState<ItemDraft>(createDraft())
  const [submitting, setSubmitting] = useState(false)

  const unusedScripts = useMemo(() => scriptsData ?? [], [scriptsData])

  const reset = () => {
    setItem(createDraft())
  }

  const submit = async () => {
    setSubmitting(true)

    try {
      const payload =
        item.mode === "existing"
          ? {
              mode: "existing" as const,
              avatarId: Number(item.avatarId),
              scriptId: Number(item.scriptId),
            }
          : {
              mode: "direct" as const,
              avatarId: Number(item.avatarId),
              content: item.content,
            }

      await requestJson("/api/tasks", {
        method: "POST",
        body: JSON.stringify(payload),
      })

      toast.success("任务创建成功")
      mutateScripts()
      reset()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "创建任务失败")
    } finally {
      setSubmitting(false)
    }
  }

  const loading = scriptsLoading

  return (
    <div className="flex flex-col gap-6">
      <Card size="sm">
        <CardHeader className="border-b">
          <CardTitle>创建视频生成任务</CardTitle>
          <CardDescription>为数字人选择或输入文案后创建视频生成任务</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {loading ? <CreateTaskSkeleton /> : null}
          {!loading ? (
            <Card size="sm">
              <CardContent className="grid gap-4 md:grid-cols-3">
                <div className="flex flex-col col-span-1 gap-2">
                  <Label htmlFor="avatar">数字人</Label>
                  <AvatarPickerField
                    id="avatar"
                    value={item.avatarId}
                    onChange={(value) => {
                      setItem((current) => ({ ...current, avatarId: value }))
                    }}
                  />
                </div>
                <div className="flex flex-col col-span-2 gap-2">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="mode">文案来源</Label>
                    <Select
                      value={item.mode}
                      onValueChange={(value: "existing" | "direct") => {
                        setItem((current) => {
                          if (value === current.mode) {
                            return current
                          }

                          if (value === "existing") {
                            return {
                              avatarId: current.avatarId,
                              mode: "existing",
                              scriptId: "",
                            }
                          }

                          return {
                            avatarId: current.avatarId,
                            mode: "direct",
                            content: "",
                          }
                        })
                      }}
                    >
                      <SelectTrigger id="mode" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectLabel>选择方式</SelectLabel>
                          <SelectItem value="direct">直接输入文案</SelectItem>
                          <SelectItem value="existing">选择已有文案</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                  {item.mode === "existing" ? (
                    <div className="flex flex-col gap-2 md:col-span-2">
                      <Label htmlFor="script">已有文案</Label>
                      <Select
                        value={item.scriptId}
                        onValueChange={(value) => {
                          setItem((current) => (current.mode === "existing" ? { ...current, scriptId: value } : current))
                        }}
                      >
                        <SelectTrigger id="script" className="w-full">
                          <SelectValue placeholder="选择未使用文案" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectLabel>未使用文案</SelectLabel>
                            {unusedScripts.map((script) => (
                              <SelectItem key={script.id} value={String(script.id)}>
                                #{script.id} {script.content.length > 50 ? script.content.slice(0, 50) + "..." : script.content}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                      {unusedScripts.length === 0 ? (
                        <div className="text-xs text-muted-foreground">当前没有未使用文案，可切换为输入文案。</div>
                      ) : null}
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2 md:col-span-2">
                      <Label htmlFor="content">文案内容</Label>
                      <Textarea
                        id="content"
                        className="h-120"
                        rows={6}
                        value={item.content}
                        onChange={(event) => {
                          setItem((current) => (current.mode === "direct" ? { ...current, content: event.target.value } : current))
                        }}
                        placeholder="填写本次视频要使用的文案内容"
                      />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : null}
          {!loading ? (
            <div className="flex justify-end">
              <Button onClick={() => void submit()} disabled={submitting}>
                {submitting ? "提交中..." : "创建任务"}
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}

function CreateTaskSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  )
}
