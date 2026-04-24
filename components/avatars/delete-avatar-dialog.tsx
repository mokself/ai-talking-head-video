"use client"

import { Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import type { AvatarItem } from "@/lib/types"
import { requestJson } from "@/lib/utils/request"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

export function DeleteAvatarDialog({
  avatar,
  onDeleted,
}: {
  avatar: AvatarItem
  onDeleted: () => void
}) {
  const remove = async () => {
    try {
      await requestJson(`/api/avatars/${avatar.id}`, { method: "DELETE" })
      toast.success("数字人已删除")
      onDeleted()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "删除失败")
    }
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" size="sm">
          <Trash2Icon data-icon="inline-start" />
          删除
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>确认删除该数字人？</AlertDialogTitle>
          <AlertDialogDescription>
            删除使用逻辑删除，历史任务仍会保留，但该数字人不会继续出现在管理列表中。
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>取消</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={() => void remove()}>
            确认删除
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
