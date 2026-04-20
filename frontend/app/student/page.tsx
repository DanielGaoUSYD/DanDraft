'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { BookOpen, Users, FileText } from 'lucide-react'
import Link from 'next/link'

// Three quick-action tiles on the student landing page.
// Only "View Projects" hits a real backend today; the other two (My Team
// and Submissions) are placeholders for upcoming iterations. They are
// disabled and tagged "coming soon" so users don't click into empty pages.
type QuickAction = {
  title: string
  description: string
  icon: typeof BookOpen
  href?: string
  comingSoon?: boolean
}

const quickActions: QuickAction[] = [
  {
    title: 'View Projects',
    description: 'Browse the project catalog and cast your preferences',
    icon: BookOpen,
    href: '/student/projects',
  },
  {
    title: 'My Team',
    description: 'Team allocation will be enabled in a later iteration',
    icon: Users,
    comingSoon: true,
  },
  {
    title: 'Submissions',
    description: 'Deliverable submissions will be enabled in a later iteration',
    icon: FileText,
    comingSoon: true,
  },
]

export default function StudentDashboard() {
  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-border bg-card p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Welcome to Student Portal</h1>
            <p className="text-muted-foreground">Manage your projects and team collaborations</p>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-auto p-6">
        <div className="grid gap-4 md:grid-cols-3">
          {quickActions.map((action) => {
            const Icon = action.icon
            const disabled = action.comingSoon || !action.href
            const cardClass = disabled
              ? 'opacity-60 cursor-not-allowed'
              : 'cursor-pointer hover:border-primary transition-colors'
            const inner = (
              <Card className={cardClass}>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <Icon className="h-6 w-6 text-primary" />
                    <CardTitle>{action.title}</CardTitle>
                  </div>
                  <CardDescription>{action.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button variant="outline" className="w-full" disabled={disabled}>
                    {action.comingSoon ? 'Coming soon' : 'Open'}
                  </Button>
                </CardContent>
              </Card>
            )
            return disabled ? (
              <div key={action.title}>{inner}</div>
            ) : (
              <Link key={action.title} href={action.href!}>
                {inner}
              </Link>
            )
          })}
        </div>
      </main>
    </div>
  )
}
