"use client"

import { type ReactNode, useState } from "react"
import { toast } from "sonner"

import { requestJson } from "@/lib/utils/request"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

export function ScriptFormDialog({
  children,
  onSuccess,
}: {
  children: ReactNode
  onSuccess: () => void
}) {
  const [open, setOpen] = useState(false)
  const [content, setContent] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const submit = async () => {
    setSubmitting(true)

    try {
      await requestJson("/api/scripts", {
        method: "POST",
        body: JSON.stringify({ content }),
      })
      toast.success("文案已创建")
      setContent("")
      setOpen(false)
      onSuccess()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "保存失败")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>新增文案</DialogTitle>
          <DialogDescription>填写一段可重复使用的视频文案内容。</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          <Label htmlFor="script-content">文案内容</Label>
          <Textarea
            id="script-content"
            rows={8}
            value={content}
            onChange={(event) => setContent(event.target.value)}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={submitting}>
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
