import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { BookOpen, Users, Download } from "lucide-react"

const features = [
  {
    title: "Your Tutorials",
    description: "View details of tutorials assigned to you",
    icon: BookOpen,
  },
  {
    title: "All Tutorials",
    description: "Browse all tutorials, filter by curriculum and tutor",
    icon: Users,
  },
  {
    title: "Export",
    description: "Export tutorial data as a CSV file",
    icon: Download,
  },
]

export default function TutorialDetailsPage() {
  return (
    <div className="p-6 md:p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Tutorial Details</h1>
        <p className="text-sm text-muted-foreground mt-1">
          View and manage tutorial classes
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
              <Button variant="outline" size="sm">Open</Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
