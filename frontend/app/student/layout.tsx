"use client"

import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar"
import { StudentSidebar } from "@/shell/sidebars/student-sidebar"
import { RoleSwitcher } from "@/shell/role-switcher"

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <SidebarProvider>
      <StudentSidebar />
      <SidebarInset>
        <div className="flex items-center justify-between gap-2 px-4 pt-4">
          <h1 className="text-lg font-semibold">Student Portal</h1>
          <RoleSwitcher />
        </div>
        <div className="p-4">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
