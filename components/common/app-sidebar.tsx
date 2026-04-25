import Link from "next/link"
import {
  BotIcon,
  ClapperboardIcon,
  FileTextIcon,
  ListChecksIcon,
} from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

const items = [
  { href: "/avatars", label: "数字人管理", icon: BotIcon },
  { href: "/scripts", label: "文案管理", icon: FileTextIcon },
  { href: "/create-task", label: "生成视频", icon: ClapperboardIcon },
  { href: "/tasks", label: "任务记录", icon: ListChecksIcon },
]

export function AppSidebar({ pathname }: { pathname: string }) {
  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader className="px-2 py-3">
        <div className="flex items-center gap-3 overflow-hidden rounded-lg border border-sidebar-border/70 bg-sidebar-accent/40 px-3 py-3 group-data-[collapsible=icon]:size-10 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <ClapperboardIcon />
          </div>
          <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
            <div className="truncate text-sm font-medium">数字人视频后台</div>
            <div className="truncate text-xs text-sidebar-foreground/70">
              口播视频生成任务管理
            </div>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>功能导航</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => {
                const Icon = item.icon
                const active = pathname === item.href

                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      tooltip={item.label}
                    >
                      <Link href={item.href}>
                        <Icon />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  )
}
