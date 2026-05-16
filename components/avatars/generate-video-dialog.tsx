"use client"

import { useMemo, useState } from "react"
import useSWR from "swr"
import { toast } from "sonner"
import { VideoIcon } from "lucide-react"

import type { AvatarItem, ScriptItem } from "@/lib/types"
import { requestJson } from "@/lib/utils/request"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
import { Textarea } from "@/components/ui/textarea"

const scriptFetcher = (url: string) => requestJson<ScriptItem[]>(url)

type Mode = "direct" | "existing"

type GenerateVideoDialogProps = {
  avatar: AvatarItem
  open: boolean
  onOpenChangeAction: (open: boolean) => void
  onSuccessAction?: () => void
}

export function GenerateVideoDialog({
  avatar,
  open,
  onOpenChangeAction,
  onSuccessAction,
}: GenerateVideoDialogProps) {
  const { data: scriptsData, isLoading: scriptsLoading } = useSWR(
    open ? "/api/scripts?used=false" : null,
    scriptFetcher
  )
  const [mode, setMode] = useState<Mode>("direct")
  const [content, setContent] = useState("")
  const [scriptId, setScriptId] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const unusedScripts = useMemo(() => scriptsData ?? [], [scriptsData])

  const reset = () => {
    setMode("direct")
    setContent("")
    setScriptId("")
  }

  const handleOpenChange = (nextOpen: boolean) => {
    onOpenChangeAction(nextOpen)
    if (!nextOpen) {
      reset()
    }
  }

  const submit = async () => {
    setSubmitting(true)
    try {
      const payload =
        mode === "existing"
          ? { mode: "existing" as const, avatarId: avatar.id, scriptId: Number(scriptId) }
          : { mode: "direct" as const, avatarId: avatar.id, content }

      await requestJson("/api/tasks", {
        method: "POST",
        body: JSON.stringify(payload),
      })

      toast.success("生成任务创建成功")
      handleOpenChange(false)
      onSuccessAction?.()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "创建任务失败")
    } finally {
      setSubmitting(false)
    }
  }

  const canSubmit =
    mode === "existing" ? scriptId !== "" : content.trim().length > 0

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>生成视频</DialogTitle>
          <DialogDescription>
            为「{avatar.name}」选择文案来源后创建视频生成任务
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="gen-mode">文案来源</Label>
            <Select
              value={mode}
              onValueChange={(value: Mode) => {
                setMode(value)
              }}
            >
              <SelectTrigger id="gen-mode" className="w-full">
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
          {mode === "existing" ? (
            <div className="flex flex-col gap-2">
              <Label htmlFor="gen-script">已有文案</Label>
              <Select
                value={scriptId}
                onValueChange={setScriptId}
                disabled={scriptsLoading}
              >
                <SelectTrigger id="gen-script" className="w-full">
                  <SelectValue placeholder={scriptsLoading ? "加载中..." : "选择未使用文案"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>未使用文案</SelectLabel>
                    {unusedScripts.map((script) => (
                      <SelectItem key={script.id} value={String(script.id)}>
                        #{script.id}{" "}
                        {script.content.length > 50
                          ? script.content.slice(0, 50) + "..."
                          : script.content}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              {unusedScripts.length === 0 && !scriptsLoading ? (
                <div className="text-xs text-muted-foreground">
                  当前没有未使用文案，可切换为直接输入。
                </div>
              ) : null}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Label htmlFor="gen-content">文案内容</Label>
              <Textarea
                id="gen-content"
                rows={6}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="填写本次视频要使用的文案内容"
              />
            </div>
          )}
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={submitting}
          >
            取消
          </Button>
          <Button
            onClick={() => void submit()}
            disabled={submitting || !canSubmit}
          >
            {submitting ? "提交中..." : "创建任务"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
