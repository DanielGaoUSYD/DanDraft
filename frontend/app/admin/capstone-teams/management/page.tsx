"use client"

import { Search, Eye } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

const teams = [
  { id: "T001", name: "Team Alpha", project: "AI Learning Platform", tutor: "Dr. Smith", status: "Active" },
  { id: "T002", name: "Team Beta", project: "Energy Dashboard", tutor: "Prof. Johnson", status: "Active" },
  { id: "T003", name: "Team Gamma", project: "Healthcare Analytics", tutor: "Dr. Williams", status: "Completed" },
  { id: "T004", name: "Team Delta", project: "Smart City App", tutor: "Prof. Brown", status: "At Risk" },
]

const statusColors: Record<string, string> = {
  "Active": "bg-green-100 text-green-800",
  "Completed": "bg-blue-100 text-blue-800",
  "At Risk": "bg-red-100 text-red-800",
}

export default function TeamManagementPage() {
  return (
    <div className="flex h-full flex-col">
      <main className="flex-1 p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold">Team Management</h1>
          <p className="text-muted-foreground">Manage capstone teams</p>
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
                  <Badge variant="secondary" className={statusColors[team.status]}>{team.status}</Badge>
                </div>
                <CardDescription>{team.project}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Tutor: {team.tutor}</span>
                  <Button variant="outline" size="sm">
                    <Eye className="h-4 w-4 mr-1" /> View
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  )
}
