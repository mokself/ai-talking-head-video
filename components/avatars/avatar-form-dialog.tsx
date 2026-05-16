"use client"

import { useState } from "react"
import { toast } from "sonner"

import type { AvatarItem } from "@/lib/types"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { getAuthHeaders } from "@/lib/utils/auth-headers"

const initialState = {
  name: "",
  enable: true,
}

function getInitialFormState(avatar: AvatarItem | null) {
  if (!avatar) {
    return initialState
  }

  return {
    name: avatar.name,
    enable: avatar.enable,
  }
}

export function AvatarFormDialog({
  open,
  onOpenChangeAction,
  avatar,
  onSuccessAction,
}: {
  open: boolean
  onOpenChangeAction: (open: boolean) => void
  avatar: AvatarItem | null
  onSuccessAction: () => void
}) {
  const dialogKey = avatar
    ? `avatar-${avatar.id}-${open ? "open" : "closed"}`
    : `new-${open ? "open" : "closed"}`

  return (
    <Dialog open={open} onOpenChange={onOpenChangeAction}>
      <AvatarFormDialogContent
        key={dialogKey}
        avatar={avatar}
        onOpenChangeAction={onOpenChangeAction}
        onSuccessAction={onSuccessAction}
      />
    </Dialog>
  )
}

function AvatarFormDialogContent({
  avatar,
  onOpenChangeAction,
  onSuccessAction,
}: {
  avatar: AvatarItem | null
  onOpenChangeAction: (open: boolean) => void
  onSuccessAction: () => void
}) {
  const [form, setForm] = useState(() => getInitialFormState(avatar))
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [voiceFile, setVoiceFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const submit = async () => {
    if (!avatar && !avatarFile) {
      toast.error("请上传数字人形象图片")
      return
    }

    if (!avatar && !voiceFile) {
      toast.error("请上传数字人声音")
      return
    }

    setSubmitting(true)

    try {
      const body = new FormData()
      body.set("name", form.name)
      body.set("enable", String(form.enable))

      if (avatarFile) {
        body.set("avatarFile", avatarFile)
      }

      if (voiceFile) {
        body.set("voiceFile", voiceFile)
      }

      const response = await fetch(
        avatar ? `/api/avatars/${avatar.id}` : "/api/avatars",
        {
          method: avatar ? "PATCH" : "POST",
          headers: getAuthHeaders(),
          body,
        }
      )

      const payload = (await response.json().catch(() => null)) as {
        message?: string
      } | null

      if (!response.ok) {
        throw new Error(payload?.message ?? "保存失败")
      }

      toast.success(avatar ? "数字人已更新" : "数字人已创建")
      onOpenChangeAction(false)
      onSuccessAction()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "保存失败")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{avatar ? "编辑数字人" : "新增数字人"}</DialogTitle>
        <DialogDescription>
          {avatar
            ? "可重新上传形象图片或声音，未选择新文件时将保留原文件。"
            : "请填写数字人名称并上传形象图片和声音。"}
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="avatar-name">名称</Label>
          <Input
            id="avatar-name"
            value={form.name}
            onChange={(event) =>
              setForm((current) => ({ ...current, name: event.target.value }))
            }
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="avatar-file">形象图片文件</Label>
          <Input
            id="avatar-file"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(event) => setAvatarFile(event.target.files?.[0] ?? null)}
          />
          {avatar ? (
            <p className="text-xs text-muted-foreground">
              不上传新图片则继续使用当前图片。
            </p>
          ) : null}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="voice-file">声音文件</Label>
          <Input
            id="voice-file"
            type="file"
            accept="audio/mpeg,audio/wav,audio/x-wav,audio/mp4,audio/ogg"
            onChange={(event) => setVoiceFile(event.target.files?.[0] ?? null)}
          />
          {avatar ? (
            <p className="text-xs text-muted-foreground">
              不上传新声音则继续使用当前声音。
            </p>
          ) : null}
        </div>
        <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
          <div className="flex flex-col gap-1">
            <div className="text-sm font-medium">启用状态</div>
            <div className="text-xs text-muted-foreground">
              禁用后将不能创建新任务。
            </div>
          </div>
          <Switch
            checked={form.enable}
            onCheckedChange={(checked) =>
              setForm((current) => ({ ...current, enable: checked }))
            }
          />
        </div>
      </div>
      <DialogFooter>
        <Button
          variant="outline"
          onClick={() => onOpenChangeAction(false)}
          disabled={submitting}
        >
          取消
        </Button>
        <Button onClick={() => void submit()} disabled={submitting}>
          {submitting ? "保存中..." : "保存"}
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
