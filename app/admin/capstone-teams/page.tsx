import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Users, BarChart2, Settings2 } from "lucide-react"
import Link from "next/link"

const features = [
  {
    title: "Team Management",
    description: "View and manage capstone team members and assignments",
    icon: Users,
    href: "/admin/capstone-teams/management",
  },
  {
    title: "Team Allocation",
    description: "Allocate students to capstone project teams",
    icon: BarChart2,
    href: "/admin/capstone-teams/allocation",
  },
  {
    title: "Team Survey",
    description: "View and manage team formation surveys",
    icon: Settings2,
    href: "/admin/capstone-teams/survey",
  },
]

export default function CapstoneTeamsPage() {
  return (
    <div className="p-6 md:p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Capstone Teams</h1>
        <p className="text-sm text-muted-foreground mt-1">
          View your allocated capstone teams and overall teams
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {features.map((feature) => (
          <Card key={feature.title} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <feature.icon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-base">{feature.title}</CardTitle>
                  <CardDescription className="text-xs">{feature.description}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Button variant="outline" size="sm" asChild>
                <Link href={feature.href}>Open</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
