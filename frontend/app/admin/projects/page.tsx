"use client"

import { FileText, TrendingUp, Search, ListChecks } from "lucide-react"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import Link from "next/link"

const projectModules = [
  {
    title: "All Projects",
    description: "Full list with filters and CSV export",
    icon: ListChecks,
    href: "/admin/projects/all",
  },
  {
    title: "Project Proposals",
    description: "Review guest submissions and confirm sponsor bindings",
    icon: FileText,
    href: "/admin/projects/proposal",
  },
  {
    title: "Project Progress",
    description: "Track project progress and milestones",
    icon: TrendingUp,
    href: "/admin/projects/progress",
  },
]

export default function ProjectsPage() {
  return (
    <div className="flex h-full flex-col">
      <main className="flex-1 p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold">Projects</h1>
          <p className="text-muted-foreground">Manage projects and proposals</p>
        </div>

        <div className="flex items-center gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search projects..." className="pl-9" />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {projectModules.map((module) => (
            <Link key={module.title} href={module.href}>
              <Card className="h-full cursor-pointer hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <module.icon className="h-5 w-5 text-primary" />
                  </div>
                  <CardTitle className="mt-3">{module.title}</CardTitle>
                  <CardDescription>{module.description}</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </main>
    </div>
  )
}
