import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

const statusMap: Record<string, { label: string; className?: string }> = {
  SUCCESS: { label: "已完成" },
  FAILED: { label: "失败", className: "bg-destructive/10 text-destructive" },
  RUNNING: { label: "进行中", className: "bg-primary/10 text-primary" },
  QUEUED: { label: "排队中", className: "bg-secondary text-secondary-foreground" },
  CREATE: { label: "已创建", className: "bg-muted text-muted-foreground" },
  CANCEL: { label: "已取消", className: "bg-muted text-muted-foreground" },
}

export function TaskStatusBadge({ status }: { status: string }) {
  const config = statusMap[status] ?? { label: status }

  return <Badge className={cn(config.className)}>{config.label}</Badge>
}
