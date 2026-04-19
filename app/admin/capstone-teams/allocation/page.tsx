"use client"

import { Search, Users } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

const teams = [
  { id: "T001", name: "Team Alpha", project: "AI Learning Platform", members: 4, maxMembers: 5 },
  { id: "T002", name: "Team Beta", project: "Energy Dashboard", members: 3, maxMembers: 5 },
  { id: "T003", name: "Team Gamma", project: "Healthcare Analytics", members: 5, maxMembers: 5 },
  { id: "T004", name: "Team Delta", project: "Smart City App", members: 4, maxMembers: 5 },
]

export default function TeamAllocationPage() {
  return (
    <div className="flex h-full flex-col">
      <main className="flex-1 p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold">Team Allocation</h1>
          <p className="text-muted-foreground">View team assignments</p>
        </div>

        <div className="flex items-center gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search teams..." className="pl-9" />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {teams.map((team) => (
            <Card key={team.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{team.name}</CardTitle>
                  <Badge variant={team.members < team.maxMembers ? "outline" : "secondary"}>
                    {team.members}/{team.maxMembers}
                  </Badge>
                </div>
                <CardDescription>{team.project}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Users className="h-4 w-4" />
                  <span>{team.members} members</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  )
}
