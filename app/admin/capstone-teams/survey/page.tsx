"use client"

import { Search, Eye } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

const surveys = [
  { id: "SV001", title: "Semester 1 2026 Team Preferences", status: "Active", responses: 98, total: 120 },
  { id: "SV002", title: "Skill Assessment Survey", status: "Active", responses: 75, total: 120 },
  { id: "SV003", title: "Semester 2 2025 Team Preferences", status: "Closed", responses: 112, total: 115 },
  { id: "SV004", title: "Project Interest Survey", status: "Draft", responses: 0, total: 0 },
]

const statusColors: Record<string, string> = {
  "Active": "bg-green-100 text-green-800",
  "Closed": "bg-slate-100 text-slate-800",
  "Draft": "bg-amber-100 text-amber-800",
}

export default function MatchMakingSurveyPage() {
  return (
    <div className="flex h-full flex-col">
      <main className="flex-1 p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold">Match Making Survey</h1>
          <p className="text-muted-foreground">View team surveys</p>
        </div>

        <div className="flex items-center gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search surveys..." className="pl-9" />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {surveys.map((survey) => (
            <Card key={survey.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <Badge variant="secondary" className={statusColors[survey.status]}>{survey.status}</Badge>
                </div>
                <CardTitle className="text-base mt-2">{survey.title}</CardTitle>
                {survey.status !== "Draft" && (
                  <CardDescription>Responses: {survey.responses}/{survey.total}</CardDescription>
                )}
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
