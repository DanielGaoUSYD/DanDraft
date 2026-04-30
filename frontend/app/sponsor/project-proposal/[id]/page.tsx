"use client"

// Sponsor-side project detail page. Delegates to the shared ProjectDetail
// component, which decides whether to show the Edit button based on
// viewerRole + ownership.

import { use } from "react"
import { ProjectDetail } from "@/features/projects/components/project-detail"

export default function SponsorProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  return (
    <ProjectDetail
      projectId={id}
      viewerRole="sponsor"
      backHref="/sponsor/project-proposal"
    />
  )
}
