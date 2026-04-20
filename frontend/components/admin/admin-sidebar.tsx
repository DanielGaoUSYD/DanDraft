"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  FolderKanban,
  Users,
  UsersRound,
  Building2,
  Database,
  Settings,
  LogOut,
  ChevronRight,
  UserCircle,
} from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Button } from "@/components/ui/button"
import { logout } from "@/lib/api/auth"

const menuItems = [
  {
    title: "Tutor Dashboard",
    icon: LayoutDashboard,
    href: "/admin",
  },
  {
    title: "Projects",
    icon: FolderKanban,
    href: "/admin/projects",
    items: [
      { title: "All Projects", href: "/admin/projects/all" },
      { title: "Project Proposal", href: "/admin/projects/proposal" },
      { title: "Project Progress", href: "/admin/projects/progress" },
    ],
  },
  {
    title: "Users",
    icon: Users,
    href: "/admin/users",
    // One sub-page per role for quick role-scoped navigation; "All users"
    // stays as the cross-role search entry point.
    items: [
      { title: "Students", href: "/admin/users/students" },
      { title: "Sponsors", href: "/admin/users/sponsors" },
      { title: "Instructors", href: "/admin/users/instructors" },
      { title: "Admins", href: "/admin/users/admins" },
      { title: "All users", href: "/admin/users" },
      { title: "Bulk upload", href: "/admin/users/bulk-upload" },
    ],
  },
  {
    title: "Capstone Teams",
    icon: UsersRound,
    href: "/admin/capstone-teams",
    items: [
      { title: "Match Making Survey", href: "/admin/capstone-teams/survey" },
      { title: "Team Allocation", href: "/admin/capstone-teams/allocation" },
      { title: "Team Management", href: "/admin/capstone-teams/management" },
    ],
  },
  {
    title: "Sponsor",
    icon: Building2,
    href: "/admin/sponsor",
    items: [
      // The Sponsor Project entry now lives under Users > Sponsors;
      // Feedback remains as a placeholder page.
      { title: "Sponsor Feedback", href: "/admin/sponsor/feedback" },
    ],
  },
  {
    title: "Data Explorer",
    icon: Database,
    href: "/admin/data-explorer",
  },
  {
    title: "My Profile",
    icon: UserCircle,
    href: "/admin/profile",
  },
  {
    title: "Settings",
    icon: Settings,
    href: "/admin/settings",
    items: [
      { title: "Profile Information", href: "/admin/settings/profile" },
      { title: "Password And Security", href: "/admin/settings/security" },
    ],
  },
]

export function AdminSidebar() {
  const pathname = usePathname()
  const routeBasedOpen = useMemo(() => {
    const activeMenu = menuItems.find((item) =>
      item.items?.some(
        (subItem) => pathname === subItem.href || pathname.startsWith(subItem.href + "/")
      )
    )
    return activeMenu ? [activeMenu.title] : []
  }, [pathname])

  const [prevPathname, setPrevPathname] = useState(pathname)
  const [openMenus, setOpenMenus] = useState<string[]>(routeBasedOpen)

  if (pathname !== prevPathname) {
    setPrevPathname(pathname)
    setOpenMenus(routeBasedOpen)
  }

  const toggleMenu = (title: string) => {
    setOpenMenus((prev) =>
      prev.includes(title)
        ? prev.filter((t) => t !== title)
        : [title]
    )
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="p-4">
        <Link href="/admin" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-red-400 via-teal-400 to-blue-500">
            <span className="text-lg font-bold text-white">M</span>
          </div>
          <span className="text-sm font-medium text-sidebar-foreground group-data-[collapsible=icon]:hidden">
            The University Of Sydney
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-2">
        <SidebarMenu>
          {menuItems.map((item) => {
            const hasSubmenu = item.items && item.items.length > 0
            const isSubItemActive = item.items?.some(
              (subItem) => pathname === subItem.href || pathname.startsWith(subItem.href + "/")
            ) ?? false
            const isOpen = openMenus.includes(item.title)
            
            // Checking Father menu(yijing)
            const hasAnyMenuOpen = openMenus.length > 0
            
            // No children menu is highlighted(yijing)
            const isParentActive = isOpen && !isSubItemActive
            
            // No father menu is highlighted(yijing)
            const isActive = hasSubmenu 
              ? isParentActive 
              : pathname === item.href && !hasAnyMenuOpen

            if (hasSubmenu) {
              return (
                <Collapsible
                  key={item.title}
                  open={isOpen}
                  onOpenChange={() => toggleMenu(item.title)}
                  className="group/collapsible"
                >
                  <SidebarMenuItem>
                    <CollapsibleTrigger asChild>
                      <SidebarMenuButton
                        isActive={isActive}
                        tooltip={item.title}
                        className={
                          isActive
                            ? "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90 hover:text-sidebar-primary-foreground"
                            : ""
                        }
                      >
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                        <ChevronRight className="ml-auto h-4 w-4 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                      </SidebarMenuButton>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {item.items?.map((subItem) => (
                          <SidebarMenuSubItem key={subItem.title}>
                            <SidebarMenuSubButton
                              asChild
                              isActive={pathname === subItem.href}
                            >
                              <Link href={subItem.href}>
                                <span>{subItem.title}</span>
                              </Link>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              )
            }

            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  asChild
                  isActive={isActive}
                  tooltip={item.title}
                  className={
                    isActive
                      ? "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90 hover:text-sidebar-primary-foreground"
                      : ""
                  }
                >
                  <Link href={item.href}>
                    <item.icon className="h-4 w-4" />
                    <span>{item.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )
          })}
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter className="p-4">
        <Button
          variant="outline"
          onClick={() => {
            logout()
            window.location.href = "/login"
          }}
          className="w-full justify-start gap-2 border-gray-300 bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-700 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
        >
          <LogOut className="h-4 w-4" />
          <span className="group-data-[collapsible=icon]:hidden">Log out</span>
        </Button>
      </SidebarFooter>
    </Sidebar>
  )
}
