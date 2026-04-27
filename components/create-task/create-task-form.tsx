"use client"

import { useMemo, useState } from "react"
import useSWR from "swr"
import { PlusIcon, Trash2Icon } from "lucide-react"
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

function createExistingDraft(): ItemDraft {
  return {
    key: crypto.randomUUID(),
    avatarId: "",
    taskId: "",
    mode: "direct",
    content: "",
  }
}

export function CreateTaskForm() {
  const { data: scriptsData, isLoading: scriptsLoading } = useSWR("/api/scripts?used=false", scriptFetcher)
  const [items, setItems] = useState<ItemDraft[]>([createExistingDraft()])
  const [submitting, setSubmitting] = useState(false)

  const unusedScripts = useMemo(() => scriptsData ?? [], [scriptsData])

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
              scriptId: Number(item.scriptId),
            }
          }

          return {
            mode: "direct" as const,
            avatarId: Number(item.avatarId),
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

  const loading = scriptsLoading

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>创建视频生成任务</CardTitle>
          <CardDescription>批量为每一个数字人选择或创建文案后创建视频生成任务</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {loading ? <CreateTaskSkeleton /> : null}
          {!loading ? (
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
                  <CardContent className="grid gap-4 md:grid-cols-3">
                    <div className="flex flex-col col-span-1 gap-2">
                      <Label htmlFor={`avatar-${item.key}`}>数字人</Label>
                      <AvatarPickerField
                        id={`avatar-${item.key}`}
                        value={item.avatarId}
                        onChange={(value) => {
                          updateItem(item.key, (current) => ({ ...current, avatarId: value }))
                        }}
                      />
                    </div>
                    <div className="flex flex-col col-span-2 gap-2">
                      <div className="flex flex-col gap-2">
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
                          <SelectTrigger id={`mode-${item.key}`} className="w-full">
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
                          <div className="text-xs text-muted-foreground">当前没有未使用文案，可切换为输入文案。</div>
                        ) : null}
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2 md:col-span-2">
                        <Label htmlFor={`content-${item.key}`}>文案内容</Label>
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
                    </div>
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
