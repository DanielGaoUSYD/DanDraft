"use client"

import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar"
import { SponsorSidebar } from "@/components/sponsor/sponsor-sidebar"
import { BackButton } from "@/components/admin/back-button"
import { ForwardButton } from "@/components/admin/forward-button"
import { RoleSwitcher } from "@/components/common/role-switcher"

export default function SponsorLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <SidebarProvider>
      <SponsorSidebar />
      <SidebarInset>
        <div className="flex items-center justify-between gap-2 px-4 pt-4">
          <BackButton />
          <div className="flex items-center gap-2">
            <RoleSwitcher />
            <ForwardButton />
          </div>
        </div>
        {children}
      </SidebarInset>
    </SidebarProvider>
  )
}
