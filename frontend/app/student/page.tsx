'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Plus, BookOpen, Users, FileText } from 'lucide-react'

export default function StudentDashboard() {
  const quickActions = [
    {
      title: 'View Projects',
      description: 'See all assigned projects',
      icon: BookOpen,
      href: '/student/projects',
    },
    {
      title: 'My Team',
      description: 'Manage team members',
      icon: Users,
      href: '/student/my-team',
    },
    {
      title: 'Submissions',
      description: 'Check your submissions',
      icon: FileText,
      href: '#',
    },
  ]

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
            return (
              <Card key={action.title} className="cursor-pointer hover:border-primary transition-colors">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <Icon className="h-6 w-6 text-primary" />
                    <CardTitle>{action.title}</CardTitle>
                  </div>
                  <CardDescription>{action.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button variant="outline" className="w-full">
                    Access
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </main>
    </div>
  )
}
