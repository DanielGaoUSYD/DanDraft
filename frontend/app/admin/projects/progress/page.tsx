"use client"

import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"

const projects = [
  { id: "P001", title: "AI Learning Platform", team: "Team Alpha", progress: 75, phase: "Development" },
  { id: "P002", title: "Energy Dashboard", team: "Team Beta", progress: 45, phase: "Design" },
  { id: "P003", title: "Healthcare Analytics", team: "Team Gamma", progress: 100, phase: "Completed" },
  { id: "P004", title: "Smart City App", team: "Team Delta", progress: 30, phase: "Planning" },
]

const phaseColors: Record<string, string> = {
  "Planning": "bg-slate-100 text-slate-800",
  "Design": "bg-purple-100 text-purple-800",
  "Development": "bg-blue-100 text-blue-800",
  "Completed": "bg-green-100 text-green-800",
}

export default function ProjectProgressPage() {
  return (
    <div className="flex h-full flex-col">
      <main className="flex-1 p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold">Project Progress</h1>
          <p className="text-muted-foreground">Track project milestones</p>
        </div>

        <div className="flex items-center gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search projects..." className="pl-9" />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {projects.map((project) => (
            <Card key={project.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{project.title}</CardTitle>
                  <Badge variant="secondary" className={phaseColors[project.phase]}>{project.phase}</Badge>
                </div>
                <CardDescription>{project.team}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-3">
                  <Progress value={project.progress} className="flex-1 h-2" />
                  <span className="text-sm font-medium">{project.progress}%</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  )
}
