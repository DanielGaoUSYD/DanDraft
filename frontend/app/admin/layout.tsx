"use client"

import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar"
import { AdminSidebar } from "@/shell/sidebars/admin-sidebar"
import { BackButton } from "@/shell/navigation/back-button"
import { ForwardButton } from "@/shell/navigation/forward-button"
import { RoleSwitcher } from "@/shell/role-switcher"

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <SidebarProvider>
      <AdminSidebar />
      <SidebarInset>
        <div className="flex items-center justify-between gap-2 px-4 pt-4">
          <BackButton />
          <div className="flex items-center gap-2">
            {/* Hidden for single-role accounts; see RoleSwitcher. */}
            <RoleSwitcher />
            <ForwardButton />
          </div>
        </div>
        {children}
      </SidebarInset>
    </SidebarProvider>
  )
}
