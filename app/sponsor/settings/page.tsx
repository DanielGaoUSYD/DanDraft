"use client"

import { ChevronLeft, User, Shield } from "lucide-react"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"

const settingsModules = [
  {
    title: "Profile Information",
    description: "Update your personal information and account details",
    icon: User,
    href: "/sponsor/settings/profile",
  },
  {
    title: "Password And Security",
    description: "Manage your password and security settings",
    icon: Shield,
    href: "/sponsor/settings/security",
  },
]

export default function SponsorSettingsPage() {
  return (
    <div className="flex h-full flex-col">
      <header className="flex h-14 items-center gap-4 border-b bg-background px-6">
        <SidebarTrigger className="-ml-2">
          <ChevronLeft className="h-4 w-4" />
        </SidebarTrigger>
        <h1 className="text-lg font-semibold">Settings</h1>
      </header>

      <main className="flex-1 p-6">
        <div className="mx-auto max-w-2xl space-y-4">
          {settingsModules.map((module) => (
            <Link key={module.title} href={module.href}>
              <Card className="transition-all hover:border-primary/20 hover:shadow-md">
                <CardHeader className="flex flex-row items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                    <module.icon className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-base">{module.title}</CardTitle>
                    <CardDescription>{module.description}</CardDescription>
                  </div>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </main>
    </div>
  )
}
