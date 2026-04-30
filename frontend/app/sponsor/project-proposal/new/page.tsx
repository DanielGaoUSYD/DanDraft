"use client"

// Sponsor "create a new project" page. Calls POST /api/projects directly;
// the backend binds `sponsor` to the current user.

import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ProjectForm } from "@/features/projects/components/project-form"
import { createProject, type ProjectFormInput } from "@/lib/api/projects"

export default function SponsorNewProposalPage() {
  const router = useRouter()

  async function handleSubmit(
    payload: ProjectFormInput | Partial<ProjectFormInput>,
  ) {
    // In mode="create" the payload is always a complete ProjectFormInput.
    const created = await createProject(payload as ProjectFormInput)
    // Navigate to the detail page after creation; fall back to the list if
    // the route is not ready yet.
    if (created?._id) {
      router.push(`/sponsor/project-proposal/${created._id}`)
    } else {
      router.push("/sponsor/project-proposal")
    }
  }

  return (
    <main className="flex-1 p-6">
      <div className="mb-4 flex items-center gap-3">
        <Link href="/sponsor/project-proposal">
          <Button variant="outline" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-semibold">New Project Proposal</h1>
          <p className="text-sm text-muted-foreground">
            You can leave optional fields blank and come back to fill them in
            later.
          </p>
        </div>
      </div>
      <ProjectForm
        mode="create"
        onSubmit={handleSubmit}
        submitLabel="Create proposal"
      />
    </main>
  )
}
