"use client"

import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar"
import { SponsorSidebar } from "@/components/sponsor/sponsor-sidebar"
import { BackButton } from "@/components/admin/back-button"
import { ForwardButton } from "@/components/admin/forward-button"

export default function SponsorLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <SidebarProvider>
      <SponsorSidebar />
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
