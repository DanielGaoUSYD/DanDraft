"use client"

import { Search, Eye } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

const projects = [
  { id: "SP001", title: "AI Customer Service Bot", sponsor: "TechCorp Inc.", status: "Approved" },
  { id: "SP002", title: "Renewable Energy Monitor", sponsor: "GreenTech Solutions", status: "Approved" },
  { id: "SP003", title: "Patient Management System", sponsor: "MedHealth Corp", status: "Under Review" },
  { id: "SP004", title: "Smart Traffic Analysis", sponsor: "Urban Dynamics", status: "Pending" },
]

const statusColors: Record<string, string> = {
  "Approved": "bg-green-100 text-green-800",
  "Under Review": "bg-blue-100 text-blue-800",
  "Pending": "bg-amber-100 text-amber-800",
}

export default function SponsorProjectPage() {
  return (
    <div className="flex h-full flex-col">
      <main className="flex-1 p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold">Sponsor Projects</h1>
          <p className="text-muted-foreground">View sponsor-submitted projects</p>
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
                  <Badge variant="secondary" className={statusColors[project.status]}>{project.status}</Badge>
                </div>
                <CardDescription>{project.sponsor}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" size="sm">
                  <Eye className="h-4 w-4 mr-1" /> View
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  )
}
