"use client"

import { useMemo, useState } from "react"
import useSWR from "swr"
import { Loader2Icon, PlusIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import type { AvatarItem, ScriptItem } from "@/lib/types"
import { requestJson } from "@/lib/utils/request"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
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

const avatarFetcher = (url: string) => requestJson<AvatarItem[]>(url)
const scriptFetcher = (url: string) => requestJson<ScriptItem[]>(url)

type ExistingItemDraft = {
  key: string
  avatarId: string
  taskId: string
  mode: "existing"
  scriptId: string
}

type DirectItemDraft = {
  key: string
  avatarId: string
  taskId: string
  mode: "direct"
  content: string
}

type ItemDraft = ExistingItemDraft | DirectItemDraft

function createExistingDraft(): ExistingItemDraft {
  return {
    key: crypto.randomUUID(),
    avatarId: "",
    taskId: "",
    mode: "existing",
    scriptId: "",
  }
}

export function CreateTaskForm() {
  const { data: avatarsData, isLoading: avatarsLoading } = useSWR("/api/avatars", avatarFetcher)
  const { data: scriptsData, isLoading: scriptsLoading } = useSWR("/api/scripts", scriptFetcher)
  const [items, setItems] = useState<ItemDraft[]>([createExistingDraft()])
  const [submitting, setSubmitting] = useState(false)

  const avatars = useMemo(() => (avatarsData ?? []).filter((avatar) => avatar.enable), [avatarsData])
  const scripts = useMemo(() => scriptsData ?? [], [scriptsData])
  const unusedScripts = useMemo(() => scripts.filter((script) => !script.used), [scripts])

  const updateItem = (key: string, updater: (item: ItemDraft) => ItemDraft) => {
    setItems((current) => current.map((item) => (item.key === key ? updater(item) : item)))
  }

  const addItem = () => {
    setItems((current) => [...current, createExistingDraft()])
  }

  const removeItem = (key: string) => {
    setItems((current) => {
      if (current.length === 1) {
        return current
      }

      return current.filter((item) => item.key !== key)
    })
  }

  const reset = () => {
    setItems([createExistingDraft()])
  }

  const submit = async () => {
    setSubmitting(true)

    try {
      const payload = {
        items: items.map((item) => {
          if (item.mode === "existing") {
            return {
              mode: "existing" as const,
              avatarId: Number(item.avatarId),
              taskId: Number(item.taskId),
              scriptId: Number(item.scriptId),
            }
          }

          return {
            mode: "direct" as const,
            avatarId: Number(item.avatarId),
            taskId: Number(item.taskId),
            content: item.content,
          }
        }),
      }

      await requestJson("/api/tasks", {
        method: "POST",
        body: JSON.stringify(payload),
      })

      toast.success("任务创建成功")
      reset()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "创建任务失败")
    } finally {
      setSubmitting(false)
    }
  }

  const loading = avatarsLoading || scriptsLoading

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>创建视频任务</CardTitle>
          <CardDescription>逐条填写数字人、RunningHub 任务 ID 与文案来源，提交后仅写入 gen_task。</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {loading ? <CreateTaskSkeleton /> : null}
          {!loading && avatars.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Loader2Icon />
                </EmptyMedia>
                <EmptyTitle>没有可用数字人</EmptyTitle>
                <EmptyDescription>请先在数字人管理中新增并启用至少一个数字人。</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : null}
          {!loading && avatars.length > 0 ? (
            <>
              {items.map((item, index) => (
                <Card key={item.key}>
                  <CardHeader className="border-b">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <CardTitle className="text-base">任务项 {index + 1}</CardTitle>
                        <CardDescription>一个任务项对应一条 gen_task 记录。</CardDescription>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={items.length === 1 || submitting}
                        onClick={() => removeItem(item.key)}
                      >
                        <Trash2Icon data-icon="inline-start" />
                        删除任务项
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="grid gap-4 md:grid-cols-2">
                    <div className="flex flex-col gap-2">
                      <Label htmlFor={`avatar-${item.key}`}>数字人</Label>
                      <Select
                        value={item.avatarId}
                        onValueChange={(value) => {
                          updateItem(item.key, (current) => ({ ...current, avatarId: value }))
                        }}
                      >
                        <SelectTrigger id={`avatar-${item.key}`} className="w-full">
                          <SelectValue placeholder="选择数字人" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectLabel>可用数字人</SelectLabel>
                            {avatars.map((avatar) => (
                              <SelectItem key={avatar.id} value={String(avatar.id)}>
                                {avatar.name}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor={`task-id-${item.key}`}>RunningHub 任务 ID</Label>
                      <Input
                        id={`task-id-${item.key}`}
                        inputMode="numeric"
                        value={item.taskId}
                        onChange={(event) => {
                          updateItem(item.key, (current) => ({ ...current, taskId: event.target.value }))
                        }}
                        placeholder="例如 10001"
                      />
                    </div>
                    <div className="flex flex-col gap-2 md:col-span-2">
                      <Label htmlFor={`mode-${item.key}`}>文案来源</Label>
                      <Select
                        value={item.mode}
                        onValueChange={(value: "existing" | "direct") => {
                          updateItem(item.key, (current) => {
                            if (value === current.mode) {
                              return current
                            }

                            if (value === "existing") {
                              return {
                                key: current.key,
                                avatarId: current.avatarId,
                                taskId: current.taskId,
                                mode: "existing",
                                scriptId: "",
                              }
                            }

                            return {
                              key: current.key,
                              avatarId: current.avatarId,
                              taskId: current.taskId,
                              mode: "direct",
                              content: "",
                            }
                          })
                        }}
                      >
                        <SelectTrigger id={`mode-${item.key}`} className="w-full md:w-65">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectLabel>选择方式</SelectLabel>
                            <SelectItem value="existing">选择已有文案</SelectItem>
                            <SelectItem value="direct">直接填写文案</SelectItem>
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </div>
                    {item.mode === "existing" ? (
                      <div className="flex flex-col gap-2 md:col-span-2">
                        <Label htmlFor={`script-${item.key}`}>已有文案</Label>
                        <Select
                          value={item.scriptId}
                          onValueChange={(value) => {
                            updateItem(item.key, (current) =>
                              current.mode === "existing" ? { ...current, scriptId: value } : current
                            )
                          }}
                        >
                          <SelectTrigger id={`script-${item.key}`} className="w-full">
                            <SelectValue placeholder="选择未使用文案" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              <SelectLabel>未使用文案</SelectLabel>
                              {unusedScripts.map((script) => (
                                <SelectItem key={script.id} value={String(script.id)}>
                                  #{script.id} {script.content.slice(0, 40)}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                        {unusedScripts.length === 0 ? (
                          <div className="text-xs text-muted-foreground">当前没有未使用文案，可切换为直接填写文案。</div>
                        ) : null}
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2 md:col-span-2">
                        <Label htmlFor={`content-${item.key}`}>直填文案</Label>
                        <Textarea
                          id={`content-${item.key}`}
                          rows={6}
                          value={item.content}
                          onChange={(event) => {
                            updateItem(item.key, (current) =>
                              current.mode === "direct" ? { ...current, content: event.target.value } : current
                            )
                          }}
                          placeholder="填写本次视频要使用的文案内容"
                        />
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
              <div className="flex flex-wrap justify-between gap-3">
                <Button variant="outline" onClick={addItem} disabled={submitting}>
                  <PlusIcon data-icon="inline-start" />
                  新增任务项
                </Button>
                <Button onClick={() => void submit()} disabled={submitting}>
                  {submitting ? "提交中..." : "创建任务"}
                </Button>
              </div>
            </>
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
