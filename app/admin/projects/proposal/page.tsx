"use client"

import { Search, Eye } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

const proposals = [
  { id: "P001", title: "AI Learning Platform", sponsor: "TechCorp Inc.", status: "In Progress" },
  { id: "P002", title: "Energy Dashboard", sponsor: "GreenTech Solutions", status: "Pending" },
  { id: "P003", title: "Healthcare Analytics", sponsor: "MedHealth Corp", status: "Completed" },
  { id: "P004", title: "Smart City App", sponsor: "Urban Dynamics", status: "In Progress" },
]

const statusColors: Record<string, string> = {
  "In Progress": "bg-blue-100 text-blue-800",
  "Pending": "bg-amber-100 text-amber-800",
  "Completed": "bg-green-100 text-green-800",
}

export default function ProjectProposalPage() {
  return (
    <div className="flex h-full flex-col">
      <main className="flex-1 p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold">Project Proposals</h1>
          <p className="text-muted-foreground">View and manage proposals</p>
        </div>

        <div className="flex items-center gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search proposals..." className="pl-9" />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {proposals.map((proposal) => (
            <Card key={proposal.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{proposal.title}</CardTitle>
                  <Badge variant="secondary" className={statusColors[proposal.status]}>{proposal.status}</Badge>
                </div>
                <CardDescription>{proposal.sponsor}</CardDescription>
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
