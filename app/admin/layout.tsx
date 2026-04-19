"use client"

import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar"
import { AdminSidebar } from "@/components/admin/admin-sidebar"
import { BackButton } from "@/components/admin/back-button"
import { ForwardButton } from "@/components/admin/forward-button"

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <SidebarProvider>
      <AdminSidebar />
      <SidebarInset>
        <div className="flex items-center justify-between px-4 pt-4">
          <BackButton />
          <ForwardButton />
        </div>
        {children}
      </SidebarInset>
    </SidebarProvider>
  )
}
