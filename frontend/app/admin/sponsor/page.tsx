"use client"

import { FolderKanban, MessageCircle } from "lucide-react"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"

const sponsorModules = [
  {
    title: "Sponsor Project",
    description: "View sponsor-submitted projects",
    icon: FolderKanban,
    href: "/admin/sponsor/project",
  },
  {
    title: "Sponsor Feedback",
    description: "View and respond to sponsor feedback",
    icon: MessageCircle,
    href: "/admin/sponsor/feedback",
  },
]

export default function SponsorPage() {
  return (
    <div className="flex h-full flex-col">
      <main className="flex-1 p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold">Sponsor</h1>
          <p className="text-muted-foreground">Manage sponsor relationships</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {sponsorModules.map((module) => (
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
