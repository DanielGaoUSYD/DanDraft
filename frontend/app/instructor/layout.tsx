"use client"

import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar"
import { InstructorSidebar } from "@/components/instructor/instructor-sidebar"
import { BackButton } from "@/components/admin/back-button"
import { ForwardButton } from "@/components/admin/forward-button"

export default function InstructorLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <SidebarProvider>
      <InstructorSidebar />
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
