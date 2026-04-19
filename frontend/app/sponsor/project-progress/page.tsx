"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Search, Eye, MessageSquare } from "lucide-react"

const projects = [
  {
    id: 1,
    title: "AI-Powered Student Support System",
    team: "Team Alpha",
    progress: 75,
    status: "On Track",
    lastUpdate: "2026-03-28",
    milestone: "Testing Phase",
  },
  {
    id: 2,
    title: "Campus Energy Monitoring Dashboard",
    team: "Team Beta",
    progress: 45,
    status: "In Progress",
    lastUpdate: "2026-03-25",
    milestone: "Development",
  },
  {
    id: 3,
    title: "Mobile App for Course Registration",
    team: "Team Gamma",
    progress: 90,
    status: "Near Completion",
    lastUpdate: "2026-03-29",
    milestone: "Final Review",
  },
]

export default function ProjectProgressPage() {
  const [searchTerm, setSearchTerm] = useState("")

  const filteredProjects = projects.filter(
    (project) =>
      project.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      project.team.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "On Track":
        return <Badge className="bg-green-100 text-green-800">{status}</Badge>
      case "In Progress":
        return <Badge className="bg-blue-100 text-blue-800">{status}</Badge>
      case "Near Completion":
        return <Badge className="bg-purple-100 text-purple-800">{status}</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  return (
    <main className="flex-1 p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-foreground">Project Progress</h1>
        <p className="text-muted-foreground">Track the progress of your sponsored projects</p>
      </div>

      <div className="mb-6">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search projects..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <div className="grid gap-6">
        {filteredProjects.map((project) => (
          <Card key={project.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-lg">{project.title}</CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    {project.team} • Last updated: {project.lastUpdate}
                  </p>
                </div>
                {getStatusBadge(project.status)}
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Overall Progress</span>
                    <span className="text-sm text-muted-foreground">{project.progress}%</span>
                  </div>
                  <Progress value={project.progress} className="h-2" />
                </div>
                <div className="flex items-center justify-between">
                  <div className="text-sm">
                    <span className="text-muted-foreground">Current Milestone: </span>
                    <span className="font-medium">{project.milestone}</span>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="gap-2">
                      <Eye className="h-4 w-4" />
                      View Details
                    </Button>
                    <Button variant="outline" size="sm" className="gap-2">
                      <MessageSquare className="h-4 w-4" />
                      Feedback
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </main>
  )
}
