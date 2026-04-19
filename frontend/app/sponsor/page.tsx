"use client"

import { FolderKanban, TrendingUp, Calendar, Settings } from "lucide-react"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"

const dashboardCards = [
  {
    title: "Project Proposal",
    description: "View and manage your submitted project proposals",
    icon: FolderKanban,
    href: "/sponsor/project-proposal",
  },
  {
    title: "Project Progress",
    description: "Track the progress of your capstone projects",
    icon: TrendingUp,
    href: "/sponsor/project-progress",
  },
  {
    title: "Schedule",
    description: "View your upcoming meetings and events",
    icon: Calendar,
    href: "/sponsor/schedule",
  },
  {
    title: "Settings",
    description: "Manage your account and preferences",
    icon: Settings,
    href: "/sponsor/settings",
  },
]

export default function SponsorDashboard() {
  return (
    <main className="flex-1 p-8">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-light text-foreground">
            Welcome to your dashboard
          </h1>
          <p className="mt-2 text-muted-foreground">Sponsor Portal — The University of Sydney</p>
        </div>

        <div className="space-y-4">
          {dashboardCards.map((card) => (
            <Link key={card.title} href={card.href}>
              <Card className="transition-all hover:shadow-md hover:border-primary/20">
                <CardHeader className="flex flex-row items-center gap-4 pb-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                    <card.icon className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div>
                    <CardTitle className="text-lg font-medium">{card.title}</CardTitle>
                    <CardDescription>{card.description}</CardDescription>
                  </div>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </main>
  )
}
