"use client"

import { useState } from "react"
import { toast } from "sonner"

import type { AvatarItem } from "@/lib/types"
import { requestJson } from "@/lib/utils/request"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"

const initialState = {
  name: "",
  avatarPath: "",
  voicePath: "",
  enable: true,
}

function getInitialFormState(avatar: AvatarItem | null) {
  if (!avatar) {
    return initialState
  }

  return {
    name: avatar.name,
    avatarPath: avatar.avatarPath,
    voicePath: avatar.voicePath,
    enable: avatar.enable,
  }
}

export function AvatarFormDialog({
  open,
  onOpenChange,
  avatar,
  onSuccess,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  avatar: AvatarItem | null
  onSuccess: () => void
}) {
  const [form, setForm] = useState(() => getInitialFormState(avatar))
  const [submitting, setSubmitting] = useState(false)

  const submit = async () => {
    setSubmitting(true)

    try {
      await requestJson(avatar ? `/api/avatars/${avatar.id}` : "/api/avatars", {
        method: avatar ? "PATCH" : "POST",
        body: JSON.stringify(form),
      })
      toast.success(avatar ? "数字人已更新" : "数字人已创建")
      onOpenChange(false)
      onSuccess()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "保存失败")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{avatar ? "编辑数字人" : "新增数字人"}</DialogTitle>
          <DialogDescription>请填写数字人名称、图片路径和语音路径。</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="avatar-name">名称</Label>
            <Input
              id="avatar-name"
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="avatar-path">图片路径</Label>
            <Input
              id="avatar-path"
              value={form.avatarPath}
              onChange={(event) => setForm((current) => ({ ...current, avatarPath: event.target.value }))}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="voice-path">语音路径</Label>
            <Input
              id="voice-path"
              value={form.voicePath}
              onChange={(event) => setForm((current) => ({ ...current, voicePath: event.target.value }))}
            />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
            <div className="flex flex-col gap-1">
              <div className="text-sm font-medium">启用状态</div>
              <div className="text-xs text-muted-foreground">禁用后将不能创建新任务。</div>
            </div>
            <Switch
              checked={form.enable}
              onCheckedChange={(checked) => setForm((current) => ({ ...current, enable: checked }))}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
            取消
          </Button>
          <Button onClick={() => void submit()} disabled={submitting}>
            {submitting ? "保存中..." : "保存"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
