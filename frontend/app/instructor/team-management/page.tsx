"use client"

import { Search, Plus, Users, UserPlus, Settings } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

const features = [
  {
    title: "View Teams",
    description: "Browse all teams and their members",
    icon: Users,
  },
  {
    title: "Create Team",
    description: "Create a new student team",
    icon: UserPlus,
  },
  {
    title: "Team Settings",
    description: "Configure team settings and permissions",
    icon: Settings,
  },
]

export default function TeamManagementPage() {
  return (
    <div className="flex h-full flex-col">
      <main className="flex-1 p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold mb-2">Team Management</h1>
          <p className="text-muted-foreground">Manage and organize student teams</p>
        </div>

        <div className="flex items-center gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search teams..." className="pl-9" />
          </div>
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            Create Team
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <Card key={feature.title} className="hover:shadow-md transition-shadow cursor-pointer">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <feature.icon className="h-5 w-5 text-primary" />
                  </div>
                  <CardTitle className="text-lg">{feature.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription>{feature.description}</CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  )
}
