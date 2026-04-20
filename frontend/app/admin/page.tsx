"use client"

import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { UsersRound, FolderKanban, BookOpen } from "lucide-react"
import {
  useStoredEmail,
  useStoredName,
  useStoredRole,
} from "@/lib/hooks/use-stored-session"

const dashboardItems = [
  {
    title: "Capstone Teams",
    description: "View your allocated capstone teams and overall teams",
    icon: UsersRound,
    href: "/admin/capstone-teams",
  },
  {
    title: "Capstone Projects & Sponsors",
    description: "View your allocated capstone projects and sponsors and overall projects",
    icon: FolderKanban,
    href: "/admin/capstone-projects",
  },
  {
    title: "Tutorial Details",
    description: "View your tutorial details",
    icon: BookOpen,
    href: "/admin/tutorial-details",
  },
]

export default function AdminDashboardPage() {
  // Read the signed-in user's details from localStorage via SSR-safe hooks.
  // Each hook returns `null` during server render / first client render, then
  // flips to the real value after hydration. No setState-in-effect involved.
  const email = useStoredEmail()
  const role = useStoredRole()
  const name = useStoredName()

  // Prefer the name / preferredName stored at login; fall back to the
  // email local part.
  const displayName = name ?? (email ? email.split("@")[0] : "there")

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto">
      {/* Welcome Header */}
      <div className="text-center mb-10">
        <h1 className="text-3xl md:text-4xl font-light text-foreground mb-2">
          Welcome to your dashboard,{" "}
          <span className="font-normal">{displayName}</span>
        </h1>
        <p className="text-muted-foreground">
          {email ?? "Not signed in"}
          {role ? ` · ${role}` : ""}
        </p>
      </div>

      {/* Dashboard Cards */}
      <div className="space-y-4">
        {dashboardItems.map((item) => (
          <Link key={item.title} href={item.href}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer border border-border/50">
              <CardContent className="flex items-center gap-5 p-6">
                <div className="w-12 h-12 rounded-lg bg-muted/50 flex items-center justify-center flex-shrink-0">
                  <item.icon className="w-6 h-6 text-muted-foreground" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-foreground">{item.title}</h2>
                  <p className="text-sm text-muted-foreground">{item.description}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
