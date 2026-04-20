"use client"

// Admin-side project detail page: all fields plus lifecycle / release-state controls.

import { use } from "react"
import { ProjectDetail } from "@/components/projects/project-detail"

export default function AdminProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  return (
    <ProjectDetail
      projectId={id}
      viewerRole="admin"
      backHref="/admin/projects/all"
    />
  )
}
