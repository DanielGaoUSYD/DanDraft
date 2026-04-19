"use client"

import { Search, Eye, Reply } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

const feedbacks = [
  { id: "FB001", sponsor: "TechCorp Inc.", team: "Team Alpha", status: "New", date: "2026-03-28" },
  { id: "FB002", sponsor: "GreenTech Solutions", team: "Team Beta", status: "Read", date: "2026-03-27" },
  { id: "FB003", sponsor: "MedHealth Corp", team: "Team Gamma", status: "Responded", date: "2026-03-25" },
  { id: "FB004", sponsor: "Urban Dynamics", team: "Team Delta", status: "Action Required", date: "2026-03-24" },
]

const statusColors: Record<string, string> = {
  "New": "bg-blue-100 text-blue-800",
  "Read": "bg-slate-100 text-slate-800",
  "Responded": "bg-green-100 text-green-800",
  "Action Required": "bg-red-100 text-red-800",
}

export default function SponsorFeedbackPage() {
  return (
    <div className="flex h-full flex-col">
      <main className="flex-1 p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold">Sponsor Feedback</h1>
          <p className="text-muted-foreground">View and respond to feedback</p>
        </div>

        <div className="flex items-center gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search feedback..." className="pl-9" />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {feedbacks.map((feedback) => (
            <Card key={feedback.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{feedback.sponsor}</CardTitle>
                  <Badge variant="secondary" className={statusColors[feedback.status]}>{feedback.status}</Badge>
                </div>
                <CardDescription>{feedback.team} - {feedback.date}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm">
                    <Eye className="h-4 w-4 mr-1" /> View
                  </Button>
                  <Button variant="outline" size="sm">
                    <Reply className="h-4 w-4 mr-1" /> Reply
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
