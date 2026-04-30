"use client"

// Student-side project detail page. Students get a read-only view plus voting.

import { use } from "react"
import { ProjectDetail } from "@/features/projects/components/project-detail"

export default function StudentProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  return (
    <ProjectDetail
      projectId={id}
      viewerRole="student"
      backHref="/student/projects"
    />
  )
}
