import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { FolderKanban, Building2, FileEdit } from "lucide-react"
import Link from "next/link"

const features = [
  {
    title: "Project Proposals",
    description: "View and manage capstone project proposals",
    icon: FileEdit,
    href: "/admin/projects/proposal",
  },
  {
    title: "Sponsor Overview",
    description: "Browse projects by sponsor and curriculum",
    icon: Building2,
    href: "/admin/sponsor/project",
  },
  {
    title: "Project Progress",
    description: "Track progress of all capstone projects",
    icon: FolderKanban,
    href: "/admin/projects/progress",
  },
]

export default function CapstoneProjectsPage() {
  return (
    <div className="p-6 md:p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Capstone Projects & Sponsors</h1>
        <p className="text-sm text-muted-foreground mt-1">
          View and manage capstone projects and their sponsors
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
